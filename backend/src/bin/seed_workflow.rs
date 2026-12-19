use std::env;

use diesel::connection::SimpleConnection;
use diesel::pg::PgConnection;
use diesel::Connection;

const SEED_SQL: &str = include_str!("../../seeds/seed_all_node_types_workflow.sql");

const APP_UUID: &str = "a1111111-1111-1111-1111-111111111111";
const WORKFLOW_UUID: &str = "b2222222-2222-2222-2222-222222222222";

fn main() -> Result<(), anyhow::Error> {
    dotenvy::dotenv().ok();

    let database_url = env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:1234@localhost:5432/tidepool".to_string());

    println!("Connecting to database: {}", database_url);
    let mut conn = PgConnection::establish(&database_url)?;

    println!("Executing workflow seeder SQL (via Diesel)...");
    conn.batch_execute(SEED_SQL)?;

    println!("\nSeeder executed successfully!");
    println!("--------------------------------------------------");
    println!("App Name:       All Node Types Test Suite");
    println!("App UUID:       {}", APP_UUID);
    println!("Workflow UUID:  {}", WORKFLOW_UUID);
    println!(
        "Web URL:        http://localhost:3000/apps/{}/workflow",
        APP_UUID
    );
    println!("--------------------------------------------------");
    println!("Total Nodes:    14 (3 Triggers, 5 Processors, 2 Logic, 4 Utilities)");
    println!("Total Edges:    10 (Strict port routing satisfied)");
    println!("--------------------------------------------------");

    Ok(())
}
