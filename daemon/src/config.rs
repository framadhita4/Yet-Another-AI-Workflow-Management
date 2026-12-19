use std::path::PathBuf;

#[derive(Clone, Debug)]
pub(crate) struct Config {
    pub(crate) data_dir: PathBuf,
    pub(crate) host: String,
    pub(crate) port: u16,
    pub(crate) debug_tcp_port: Option<u16>,
}

impl Config {
    pub(crate) fn from_env() -> anyhow::Result<Self> {
        let data_dir: PathBuf = std::env::var("DAEMON_DATA_DIR")
            .unwrap_or_else(|_| "./data/daemon".into())
            .into();
        std::fs::create_dir_all(&data_dir)?;

        let debug_tcp_port = std::env::var("DEBUG_TCP_PORT")
            .ok()
            .and_then(|s| s.parse().ok());

        let host = std::env::var("DAEMON_HOST").unwrap_or_else(|_| "127.0.0.1".into());
        let port: u16 = std::env::var("DAEMON_PORT")
            .unwrap_or_else(|_| "3101".into())
            .parse()?;

        Ok(Self {
            data_dir,
            host,
            port,
            debug_tcp_port,
        })
    }
}
