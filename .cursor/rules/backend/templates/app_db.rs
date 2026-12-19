use sqlx::PgPool;
use std::sync::Arc;

/// Shared database pool — stored in AppState and cloned into repositories.
#[derive(Clone)]
pub struct AppDb {
    pub pool: Arc<PgPool>,
}

impl AppDb {
    pub async fn connect(database_url: &str) -> Result<Self, sqlx::Error> {
        let pool = PgPool::connect(database_url).await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Self {
            pool: Arc::new(pool),
        })
    }
}
