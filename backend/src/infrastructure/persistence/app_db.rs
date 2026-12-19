use std::sync::Arc;

use diesel::Connection;
use diesel_async::pooled_connection::deadpool::{Object, Pool};
use diesel_async::pooled_connection::AsyncDieselConnectionManager;
use diesel_async::AsyncPgConnection;
use diesel_migrations::{embed_migrations, EmbeddedMigrations, MigrationHarness};

use crate::application::errors::app_error::AppError;

pub const MIGRATIONS: EmbeddedMigrations = embed_migrations!("./migrations");

pub type DbPool = Pool<AsyncPgConnection>;
pub type DbConn = Object<AsyncPgConnection>;

#[derive(Clone)]
pub struct AppDb {
    pub pool: Arc<DbPool>,
}

impl AppDb {
    pub async fn connect(database_url: &str) -> Result<Self, anyhow::Error> {
        // Run pending migrations synchronously in a blocking task so we don't stall Tokio
        let url_for_migration = database_url.to_string();
        tokio::task::spawn_blocking(move || -> Result<(), anyhow::Error> {
            let mut sync_conn = diesel::pg::PgConnection::establish(&url_for_migration)
                .map_err(|e| anyhow::anyhow!("Failed to connect to database for migrations: {e}"))?;
            sync_conn
                .run_pending_migrations(MIGRATIONS)
                .map_err(|e| anyhow::anyhow!("Failed to run diesel migrations: {e}"))?;
            Ok(())
        })
        .await??;

        let manager = AsyncDieselConnectionManager::<AsyncPgConnection>::new(database_url);
        let pool = Pool::builder(manager)
            .build()
            .map_err(|e| anyhow::anyhow!("Failed to build diesel-async connection pool: {e}"))?;

        Ok(Self {
            pool: Arc::new(pool),
        })
    }

    pub async fn get(&self) -> Result<DbConn, AppError> {
        self.pool.get().await.map_err(|e| {
            AppError::Infra(anyhow::anyhow!(
                "Failed to obtain database connection from pool: {e}"
            ))
        })
    }
}
