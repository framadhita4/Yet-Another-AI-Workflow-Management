use std::env;
use std::fs;
use std::path::{Path, PathBuf};

use clap::{Parser, Subcommand};
use diesel::connection::SimpleConnection;
use diesel::pg::PgConnection;
use diesel::Connection;
use diesel_migrations::MigrationHarness;

use backend::infrastructure::persistence::app_db::MIGRATIONS;
use backend::infrastructure::seeder::json_transformer::{json_to_sql, transform_file};

#[derive(Parser)]
#[command(
    name = "db",
    about = "YAWM Database Management CLI (Diesel Migrations & Seeders)"
)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Run all pending migrations
    Migrate,
    /// Revert the latest migration
    Rollback,
    /// Revert and re-apply the latest migration
    Redo,
    /// Execute database seeds from the seeds/ directory (supports .sql and .json)
    Seed {
        /// Name of seed to run: "all", "catalog", "google-sheets", "workflow", or a filename
        #[arg(default_value = "all")]
        target: String,
    },
    /// Transform JSON seeder file(s) into PostgreSQL SQL statements
    JsonToSql {
        /// Path to input JSON seed file (or omitted to convert all in seeds/json)
        input: Option<PathBuf>,
        /// Optional path to write output SQL file (if omitted, automatically derived)
        output: Option<PathBuf>,
        /// Explicit output path flag (alternative to second positional argument)
        #[arg(short, long)]
        out: Option<PathBuf>,
        /// Output generated SQL to stdout instead of writing to a file
        #[arg(long)]
        stdout: bool,
    },
}

fn get_database_url() -> String {
    dotenvy::dotenv().ok();
    env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:1234@localhost:5432/tidepool".to_string())
}

fn run_seed_file(conn: &mut PgConnection, file_path: &Path) -> Result<(), anyhow::Error> {
    let file_name = file_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown");
    println!("  -> Running seed: {}", file_name);

    let sql = if file_path.extension().and_then(|s| s.to_str()) == Some("json") {
        let content = fs::read_to_string(file_path)?;
        json_to_sql(&content)?
    } else {
        fs::read_to_string(file_path)?
    };

    conn.batch_execute(&sql)?;

    println!("     ✓ Completed: {}", file_name);
    Ok(())
}

fn find_seeds_dir() -> Result<PathBuf, anyhow::Error> {
    let candidates = [
        PathBuf::from("seeds"),
        PathBuf::from("backend/seeds"),
        PathBuf::from("../seeds"),
    ];
    for dir in &candidates {
        if dir.exists() && dir.is_dir() {
            return Ok(dir.clone());
        }
    }
    Err(anyhow::anyhow!(
        "Seeds directory not found in 'seeds/' or 'backend/seeds/'"
    ))
}

fn determine_output_path(input_path: &Path, explicit_output: Option<&Path>) -> PathBuf {
    if let Some(out) = explicit_output {
        return out.to_path_buf();
    }

    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("seed");

    // If input is located inside a 'json' directory (e.g. ./backend/seeds/json/seed_foo.json),
    // automatically output to the parent directory (e.g. ./backend/seeds/seed_foo.sql)
    if let Some(parent) = input_path.parent() {
        if parent.file_name().and_then(|n| n.to_str()) == Some("json") {
            if let Some(grandparent) = parent.parent() {
                return grandparent.join(format!("{stem}.sql"));
            }
        }
    }

    // Default fallback: same directory with .sql extension
    input_path.with_extension("sql")
}

fn resolve_seed_file(dir: &Path, name: &str) -> Option<PathBuf> {
    // 1. Direct path check
    let direct = dir.join(name);
    if direct.exists() {
        return Some(direct);
    }

    // 2. Check in seeds/json/
    let in_json_dir = dir.join("json").join(format!("{name}.json"));
    if in_json_dir.exists() {
        return Some(in_json_dir);
    }

    // 3. Try with .json and .sql extensions in dir
    let json_candidate = dir.join(format!("{name}.json"));
    if json_candidate.exists() {
        return Some(json_candidate);
    }

    let sql_candidate = dir.join(format!("{name}.sql"));
    if sql_candidate.exists() {
        return Some(sql_candidate);
    }

    None
}

fn main() -> Result<(), anyhow::Error> {
    let cli = Cli::parse();

    // JsonToSql doesn't require a database connection
    if let Commands::JsonToSql {
        input,
        output,
        out,
        stdout,
    } = cli.command
    {
        println!("==================================================");
        println!("YAWM JSON-to-SQL Seeder Transformer");
        println!("==================================================");

        let explicit_output = out.or(output);

        match input {
            Some(input_path) => {
                let out_path = if stdout {
                    None
                } else {
                    Some(determine_output_path(
                        &input_path,
                        explicit_output.as_deref(),
                    ))
                };

                println!("Input:  {}", input_path.display());
                if let Some(ref dst) = out_path {
                    println!("Output: {}", dst.display());
                } else {
                    println!("Output: <stdout>");
                }

                let sql = transform_file(&input_path, out_path.as_deref())?;

                if let Some(ref dst) = out_path {
                    println!(
                        "\n✓ SQL successfully generated and written to {}",
                        dst.display()
                    );
                } else {
                    println!("\n--- Generated SQL ---\n");
                    println!("{sql}");
                    println!("\n---------------------");
                }
            }
            None => {
                // If no input path provided, scan seeds/json for all .json seeders
                let seeds_dir = find_seeds_dir()?;
                let json_dir = seeds_dir.join("json");

                let mut json_files = Vec::new();
                if json_dir.exists() && json_dir.is_dir() {
                    if let Ok(entries) = fs::read_dir(&json_dir) {
                        for entry in entries.flatten() {
                            let p = entry.path();
                            if p.extension().and_then(|s| s.to_str()) == Some("json") {
                                json_files.push(p);
                            }
                        }
                    }
                }

                // Also check seeds_dir root for any .json files
                if let Ok(entries) = fs::read_dir(&seeds_dir) {
                    for entry in entries.flatten() {
                        let p = entry.path();
                        if p.extension().and_then(|s| s.to_str()) == Some("json") {
                            json_files.push(p);
                        }
                    }
                }

                if json_files.is_empty() {
                    return Err(anyhow::anyhow!(
                        "No .json seed files found in {} or {}",
                        json_dir.display(),
                        seeds_dir.display()
                    ));
                }

                json_files.sort();
                println!(
                    "Found {} JSON seed file(s) to transform:\n",
                    json_files.len()
                );

                for json_file in json_files {
                    let out_path = determine_output_path(&json_file, None);
                    transform_file(&json_file, Some(&out_path))?;
                    println!(
                        "  ✓ {} -> {}",
                        json_file
                            .file_name()
                            .and_then(|s| s.to_str())
                            .unwrap_or("?"),
                        out_path.display()
                    );
                }
                println!("\n✓ All JSON seeds transformed successfully.");
            }
        }

        return Ok(());
    }

    let database_url = get_database_url();

    println!("==================================================");
    println!("YAWM Database Management (Diesel)");
    println!("Target Database: {}", database_url);
    println!("==================================================");

    let mut conn = PgConnection::establish(&database_url)
        .map_err(|e| anyhow::anyhow!("Failed to connect to database: {e}"))?;

    match cli.command {
        Commands::JsonToSql { .. } => unreachable!(),
        Commands::Migrate => {
            println!("\nRunning pending migrations...");
            let applied = conn
                .run_pending_migrations(MIGRATIONS)
                .map_err(|e| anyhow::anyhow!("Migration execution failed: {e}"))?;

            if applied.is_empty() {
                println!("Database is already up to date. No pending migrations.");
            } else {
                println!("\nSuccessfully applied {} migration(s):", applied.len());
                for migration in applied {
                    println!("  ✓ Applied: {}", migration);
                }
            }
        }
        Commands::Rollback => {
            println!("\nReverting latest migration...");
            let reverted = conn
                .revert_last_migration(MIGRATIONS)
                .map_err(|e| anyhow::anyhow!("Migration revert failed: {e}"))?;

            println!("  ✓ Reverted migration: {}", reverted);
        }
        Commands::Redo => {
            println!("\nRedoing latest migration (revert + migrate)...");
            let reverted = conn
                .revert_last_migration(MIGRATIONS)
                .map_err(|e| anyhow::anyhow!("Migration revert failed: {e}"))?;
            println!("  ✓ Reverted: {}", reverted);

            let applied = conn
                .run_pending_migrations(MIGRATIONS)
                .map_err(|e| anyhow::anyhow!("Migration apply failed: {e}"))?;
            for migration in applied {
                println!("  ✓ Re-applied: {}", migration);
            }
        }
        Commands::Seed { target } => {
            println!("\nExecuting database seeds [target = {}]...", target);
            let target_dir = find_seeds_dir()?;

            let mut executed_count = 0;

            match target.to_lowercase().as_str() {
                "all" => {
                    let mut files = Vec::new();
                    let mut stems = std::collections::HashSet::new();

                    // 1. Check for JSON seeds in json/ subdir
                    let json_sub = target_dir.join("json");
                    if json_sub.exists() && json_sub.is_dir() {
                        if let Ok(entries) = fs::read_dir(&json_sub) {
                            for entry in entries.flatten() {
                                let path = entry.path();
                                if path.extension().and_then(|s| s.to_str()) == Some("json") {
                                    if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                                        stems.insert(stem.to_string());
                                        files.push(path);
                                    }
                                }
                            }
                        }
                    }

                    // 2. Check for JSON seeds in root of target_dir
                    if let Ok(entries) = fs::read_dir(&target_dir) {
                        for entry in entries.flatten() {
                            let path = entry.path();
                            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                                if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                                    if !stems.contains(stem) {
                                        stems.insert(stem.to_string());
                                        files.push(path);
                                    }
                                }
                            }
                        }
                    }

                    // 3. Check for SQL seeds where no JSON seed with the same stem exists
                    if let Ok(entries) = fs::read_dir(&target_dir) {
                        for entry in entries.flatten() {
                            let path = entry.path();
                            if path.extension().and_then(|s| s.to_str()) == Some("sql") {
                                if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                                    if !stems.contains(stem) {
                                        files.push(path);
                                    }
                                }
                            }
                        }
                    }

                    files.sort();

                    if files.is_empty() {
                        println!("No seed files found in {}", target_dir.display());
                    } else {
                        for path in files {
                            run_seed_file(&mut conn, &path)?;
                            executed_count += 1;
                        }
                    }
                }
                "catalog" | "google-sheets" | "google_sheets" => {
                    if let Some(seed_file) =
                        resolve_seed_file(&target_dir, "seed_google_sheets_catalog")
                    {
                        run_seed_file(&mut conn, &seed_file)?;
                        executed_count += 1;
                    } else {
                        return Err(anyhow::anyhow!(
                            "Seed file for catalog/google-sheets not found in {}",
                            target_dir.display()
                        ));
                    }
                }
                "workflow" | "workflows" => {
                    if let Some(seed_file) =
                        resolve_seed_file(&target_dir, "seed_all_node_types_workflow")
                    {
                        run_seed_file(&mut conn, &seed_file)?;
                        executed_count += 1;
                    } else {
                        return Err(anyhow::anyhow!(
                            "Seed file for workflow not found in {}",
                            target_dir.display()
                        ));
                    }
                }
                custom => {
                    if let Some(seed_file) = resolve_seed_file(&target_dir, custom) {
                        run_seed_file(&mut conn, &seed_file)?;
                        executed_count += 1;
                    } else {
                        return Err(anyhow::anyhow!(
                            "Custom seed file not found: {} (searched in {})",
                            custom,
                            target_dir.display()
                        ));
                    }
                }
            }

            println!(
                "\n✓ Successfully executed {} seed script(s)!",
                executed_count
            );
        }
    }

    println!("\nOperation completed successfully.");
    Ok(())
}
