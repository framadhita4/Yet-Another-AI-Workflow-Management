use std::fs;
use std::path::Path;

use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OnConflictConfig {
    #[serde(default)]
    pub columns: Vec<String>,
    #[serde(default = "default_action")]
    pub action: String, // "update" or "nothing"
    #[serde(default)]
    pub update_columns: Vec<String>,
}

fn default_action() -> String {
    "update".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TableSeed {
    pub table: String,
    #[serde(default)]
    pub on_conflict: Option<OnConflictConfig>,
    #[serde(default)]
    pub conflict_columns: Option<Vec<String>>,
    pub records: Vec<serde_json::Map<String, Value>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(untagged)]
pub enum SeedInput {
    Structured { seeds: Vec<TableSeed> },
    List(Vec<TableSeed>),
    Dictionary(serde_json::Map<String, Value>),
}

/// Infer default conflict columns for standard tables if not explicitly specified.
fn infer_conflict_columns(table: &str, record: &serde_json::Map<String, Value>) -> Vec<String> {
    match table {
        "catalog_plugins" | "plugins" => vec!["slug".to_string()],
        "catalog_plugin_versions" => vec!["plugin_slug".to_string(), "version".to_string()],
        "apps"
        | "app_workflows"
        | "knowledge_collections"
        | "knowledge_documents"
        | "knowledge_chunks"
        | "refresh_tokens" => vec!["uuid".to_string()],
        "users" => {
            if record.contains_key("email") {
                vec!["email".to_string()]
            } else {
                vec!["uuid".to_string()]
            }
        }
        "plugin_credentials" => vec![
            "user_uuid".to_string(),
            "plugin_uuid".to_string(),
            "credential_name".to_string(),
        ],
        "plugin_webhook_tokens" => vec!["token".to_string()],
        _ => {
            if record.contains_key("uuid") {
                vec!["uuid".to_string()]
            } else if record.contains_key("slug") {
                vec!["slug".to_string()]
            } else if record.contains_key("id") {
                vec!["id".to_string()]
            } else {
                vec![]
            }
        }
    }
}

/// Convert a single JSON value into an appropriate SQL literal expression.
fn format_sql_value(val: &Value) -> String {
    match val {
        Value::Null => "NULL".to_string(),
        Value::Bool(b) => {
            if *b {
                "true".to_string()
            } else {
                "false".to_string()
            }
        }
        Value::Number(n) => n.to_string(),
        Value::String(s) => {
            // Check for explicit SQL expressions
            if s.eq_ignore_ascii_case("now()") {
                "NOW()".to_string()
            } else if s.eq_ignore_ascii_case("gen_random_uuid()") {
                "gen_random_uuid()".to_string()
            } else if s.eq_ignore_ascii_case("default") {
                "DEFAULT".to_string()
            } else if let Some(raw_sql) = s.strip_prefix("sql:") {
                raw_sql.to_string()
            } else {
                // Escape single quotes for SQL string literal
                let escaped = s.replace('\'', "''");
                format!("'{escaped}'")
            }
        }
        Value::Array(_) | Value::Object(_) => {
            // Serialize complex objects/arrays to a JSON string and cast to jsonb
            let json_str = serde_json::to_string(val).unwrap_or_else(|_| "{}".to_string());
            let escaped = json_str.replace('\'', "''");
            format!("'{escaped}'::jsonb")
        }
    }
}

/// Parses the seed input (structured, list, or dictionary) into a list of TableSeed items.
pub fn parse_seed_input(raw_json: &str) -> Result<Vec<TableSeed>, anyhow::Error> {
    let parsed: SeedInput = serde_json::from_str(raw_json)
        .map_err(|e| anyhow::anyhow!("Failed to parse seeder JSON: {e}"))?;

    let seeds = match parsed {
        SeedInput::Structured { seeds } => seeds,
        SeedInput::List(list) => list,
        SeedInput::Dictionary(map) => {
            let mut list = Vec::new();
            for (table_name, val) in map {
                if let Value::Array(arr) = val {
                    let mut records = Vec::new();
                    for item in arr {
                        if let Value::Object(obj) = item {
                            records.push(obj);
                        }
                    }
                    if !records.is_empty() {
                        list.push(TableSeed {
                            table: table_name,
                            on_conflict: None,
                            conflict_columns: None,
                            records,
                        });
                    }
                }
            }
            list
        }
    };

    Ok(seeds)
}

/// Transforms a JSON seeder string into executable PostgreSQL SQL statements.
pub fn json_to_sql(raw_json: &str) -> Result<String, anyhow::Error> {
    let seeds = parse_seed_input(raw_json)?;
    let mut sql_statements = Vec::new();

    for table_seed in seeds {
        let table = table_seed.table;
        if table_seed.records.is_empty() {
            continue;
        }

        for record in table_seed.records {
            let mut columns: Vec<String> = record.keys().cloned().collect();
            // Deterministic column ordering for reproducible SQL
            columns.sort();

            let col_list = columns.join(", ");
            let val_list = columns
                .iter()
                .map(|col| {
                    let v = record.get(col).unwrap_or(&Value::Null);
                    format_sql_value(v)
                })
                .collect::<Vec<_>>()
                .join(", ");

            // Determine conflict configuration
            let conflict_cfg = if let Some(ref c) = table_seed.on_conflict {
                c.clone()
            } else if let Some(ref cols) = table_seed.conflict_columns {
                OnConflictConfig {
                    columns: cols.clone(),
                    action: "update".to_string(),
                    update_columns: vec![],
                }
            } else {
                let inferred = infer_conflict_columns(&table, &record);
                OnConflictConfig {
                    columns: inferred,
                    action: "update".to_string(),
                    update_columns: vec![],
                }
            };

            let insert_clause =
                format!("INSERT INTO {table} (\n    {col_list}\n) VALUES (\n    {val_list}\n)");

            if conflict_cfg.columns.is_empty() {
                sql_statements.push(format!("{insert_clause};"));
                continue;
            }

            let conflict_cols_str = conflict_cfg.columns.join(", ");
            let conflict_clause = match conflict_cfg.action.to_lowercase().as_str() {
                "nothing" | "ignore" => {
                    format!("ON CONFLICT ({conflict_cols_str}) DO NOTHING")
                }
                _ => {
                    let update_cols: Vec<String> = if !conflict_cfg.update_columns.is_empty() {
                        conflict_cfg.update_columns
                    } else {
                        columns
                            .iter()
                            .filter(|c| !conflict_cfg.columns.contains(c))
                            .cloned()
                            .collect()
                    };

                    let mut set_clauses: Vec<String> = update_cols
                        .iter()
                        .map(|c| format!("    {c} = EXCLUDED.{c}"))
                        .collect();

                    // If table has updated_at and it wasn't already in columns, add updated_at = NOW()
                    if !columns.iter().any(|c| c == "updated_at") {
                        set_clauses.push("    updated_at = NOW()".to_string());
                    }

                    if set_clauses.is_empty() {
                        format!("ON CONFLICT ({conflict_cols_str}) DO NOTHING")
                    } else {
                        let sets_str = set_clauses.join(",\n");
                        format!("ON CONFLICT ({conflict_cols_str}) DO UPDATE SET\n{sets_str}")
                    }
                }
            };

            sql_statements.push(format!("{insert_clause}\n{conflict_clause};"));
        }
    }

    Ok(sql_statements.join("\n\n"))
}

/// Reads a JSON file, transforms it to SQL, and optionally writes it to an output file.
pub fn transform_file(
    input_path: &Path,
    output_path: Option<&Path>,
) -> Result<String, anyhow::Error> {
    let content = fs::read_to_string(input_path)
        .map_err(|e| anyhow::anyhow!("Failed to read {}: {e}", input_path.display()))?;

    let sql = json_to_sql(&content)?;

    if let Some(out) = output_path {
        fs::write(out, &sql)
            .map_err(|e| anyhow::anyhow!("Failed to write to {}: {e}", out.display()))?;
    }

    Ok(sql)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_simple_json_to_sql() {
        let json = r#"
        {
          "seeds": [
            {
              "table": "catalog_plugins",
              "on_conflict": {
                "columns": ["slug"],
                "action": "update"
              },
              "records": [
                {
                  "slug": "yawm:test",
                  "display_name": "Test Plugin",
                  "is_signed": true,
                  "manifest": { "name": "test", "version": "1.0.0" }
                }
              ]
            }
          ]
        }
        "#;

        let sql = json_to_sql(json).unwrap();
        assert!(sql.contains("INSERT INTO catalog_plugins"));
        assert!(sql.contains("'yawm:test'"));
        assert!(sql.contains("'Test Plugin'"));
        assert!(sql.contains("true"));
        assert!(sql.contains("ON CONFLICT (slug) DO UPDATE SET"));
        assert!(sql.contains("display_name = EXCLUDED.display_name"));
        assert!(sql.contains("updated_at = NOW()"));
    }
}
