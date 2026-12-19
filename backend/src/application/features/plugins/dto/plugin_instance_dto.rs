use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use crate::domain::entities::plugin_instance::PluginInstance;

#[derive(Debug, Serialize)]
pub struct PluginInstanceDto {
    pub uuid: Uuid,
    pub plugin_uuid: Uuid,
    pub runtime_type: String,
    pub status: String,
    pub pid: Option<i32>,
    pub started_at: Option<DateTime<Utc>>,
    pub last_heartbeat: Option<DateTime<Utc>>,
}

impl From<PluginInstance> for PluginInstanceDto {
    fn from(i: PluginInstance) -> Self {
        Self {
            uuid: i.uuid,
            plugin_uuid: i.plugin_uuid,
            runtime_type: i.runtime_type.as_str().to_string(),
            status: i.status.as_str().to_string(),
            pid: i.pid,
            started_at: i.started_at,
            last_heartbeat: i.last_heartbeat,
        }
    }
}
