use std::{collections::HashMap, path::PathBuf, sync::Arc};

use tokio::sync::Mutex;
use uuid::Uuid;

use crate::manifest::PluginManifest;

#[derive(Clone)]
pub(crate) struct AppState {
    pub(crate) data_dir: PathBuf,
    pub(crate) installs: Arc<Mutex<HashMap<Uuid, InstallRecord>>>,
    pub(crate) processes: Arc<Mutex<HashMap<Uuid, ProcessHandle>>>,
    pub(crate) debug_tcp_port: Option<u16>,
}

impl AppState {
    pub(crate) fn new(data_dir: PathBuf, debug_tcp_port: Option<u16>) -> Self {
        Self {
            data_dir,
            installs: Arc::new(Mutex::new(HashMap::new())),
            processes: Arc::new(Mutex::new(HashMap::new())),
            debug_tcp_port,
        }
    }
}

#[derive(Clone)]
pub(crate) struct InstallRecord {
    pub(crate) root: PathBuf,
    pub(crate) manifest: PluginManifest,
}

pub(crate) struct ProcessHandle {
    /// None for model_provider / no entry process
    pub(crate) child: Option<tokio::process::Child>,
    #[allow(dead_code)]
    pub(crate) last_env: HashMap<String, String>,
}
