use std::env;

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub database_url: String,
    pub jwt_secret: String,
    pub jwt_expiration_hours: i64,
    pub google_client_id: String,
    pub google_client_secret: String,
    pub encryption_key: String,
    pub refresh_token_days: i64,
    pub host: String,
    pub port: u16,
    pub public_api_url: String,
    pub plugin_package_dir: String,
    pub temp_upload_dir: String,
    pub daemon_url: Option<String>,
    pub plugin_signing_public_key: Option<String>,
    pub ollama_base_url: String,
    pub embedding_provider: String,
    pub embedding_model: String,
    pub embedding_dimensions: usize,
    pub llm_provider: String,
}

fn required_env(key: &str) -> Result<String, anyhow::Error> {
    env::var(key).map_err(|_| anyhow::anyhow!("missing env var {key}"))
}

impl AppConfig {
    pub fn load() -> Result<Self, anyhow::Error> {
        dotenvy::dotenv().ok();

        let database_url = required_env("DATABASE_URL")?;
        let jwt_secret = required_env("JWT_SECRET")?;
        let jwt_expiration_hours: i64 = required_env("JWT_EXPIRATION_HOURS")?.parse()?;
        let google_client_id = required_env("GOOGLE_CLIENT_ID")?;
        let google_client_secret = required_env("GOOGLE_CLIENT_SECRET")?;
        let encryption_key = required_env("ENCRYPTION_KEY")?;
        let refresh_token_days: i64 = env::var("REFRESH_TOKEN_DAYS")
            .unwrap_or_else(|_| "30".into())
            .parse()?;
        let host = env::var("HOST").unwrap_or_else(|_| "0.0.0.0".into());
        let port: u16 = env::var("PORT").unwrap_or_else(|_| "3001".into()).parse()?;
        let public_api_url =
            env::var("PUBLIC_API_URL").unwrap_or_else(|_| format!("http://127.0.0.1:{port}"));

        let plugin_package_dir =
            env::var("PLUGIN_PACKAGE_DIR").unwrap_or_else(|_| "data/plugin-packages".into());
        let temp_upload_dir =
            env::var("TEMP_UPLOAD_DIR").unwrap_or_else(|_| "data/temp-uploads".into());

        let daemon_url = env::var("DAEMON_URL").ok();
        let plugin_signing_public_key = env::var("PLUGIN_SIGNING_PUBLIC_KEY").ok();

        let ollama_base_url =
            env::var("OLLAMA_BASE_URL").unwrap_or_else(|_| "http://localhost:11434".into());
        let embedding_provider = env::var("EMBEDDING_PROVIDER").unwrap_or_else(|_| "openai".into());
        let embedding_model =
            env::var("EMBEDDING_MODEL").unwrap_or_else(|_| "text-embedding-3-small".into());
        let embedding_dimensions: usize = env::var("EMBEDDING_DIMENSIONS")
            .unwrap_or_else(|_| "1536".into())
            .parse()?;
        let llm_provider = env::var("LLM_PROVIDER").unwrap_or_else(|_| "openai".into());

        Ok(Self {
            database_url,
            jwt_secret,
            jwt_expiration_hours,
            google_client_id,
            google_client_secret,
            encryption_key,
            refresh_token_days,
            host,
            port,
            public_api_url,
            plugin_package_dir,
            temp_upload_dir,
            daemon_url,
            plugin_signing_public_key,
            ollama_base_url,
            embedding_provider,
            embedding_model,
            embedding_dimensions,
            llm_provider,
        })
    }
}
