use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone, PartialEq)]
pub enum RuntimeType {
    Local,
    Serverless,
    Debug,
}

impl RuntimeType {
    pub fn as_str(&self) -> &'static str {
        match self {
            RuntimeType::Local => "local",
            RuntimeType::Serverless => "serverless",
            RuntimeType::Debug => "debug",
        }
    }
}

impl TryFrom<&str> for RuntimeType {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "local" => Ok(RuntimeType::Local),
            "serverless" => Ok(RuntimeType::Serverless),
            "debug" => Ok(RuntimeType::Debug),
            other => Err(DomainError::Validation(format!(
                "unknown runtime type: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum InstanceStatus {
    Starting,
    Running,
    Stopped,
    Error,
}

impl InstanceStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            InstanceStatus::Starting => "starting",
            InstanceStatus::Running => "running",
            InstanceStatus::Stopped => "stopped",
            InstanceStatus::Error => "error",
        }
    }
}

impl TryFrom<&str> for InstanceStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, DomainError> {
        match value {
            "starting" => Ok(InstanceStatus::Starting),
            "running" => Ok(InstanceStatus::Running),
            "stopped" => Ok(InstanceStatus::Stopped),
            "error" => Ok(InstanceStatus::Error),
            other => Err(DomainError::Validation(format!(
                "unknown instance status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone)]
pub struct PluginInstance {
    pub uuid: Uuid,
    pub plugin_uuid: Uuid,
    pub runtime_type: RuntimeType,
    pub status: InstanceStatus,
    pub pid: Option<i32>,
    pub port: Option<i32>,
    pub started_at: Option<DateTime<Utc>>,
    pub last_heartbeat: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
    pub deleted_at: Option<DateTime<Utc>>,
}

impl PluginInstance {
    pub fn new(plugin_uuid: Uuid, runtime_type: RuntimeType) -> Self {
        Self {
            uuid: Uuid::new_v4(),
            plugin_uuid,
            runtime_type,
            status: InstanceStatus::Stopped,
            pid: None,
            port: None,
            started_at: None,
            last_heartbeat: None,
            created_at: Utc::now(),
            updated_at: None,
            deleted_at: None,
        }
    }

    pub fn mark_starting(&mut self) {
        self.status = InstanceStatus::Starting;
        self.updated_at = Some(Utc::now());
    }

    pub fn mark_running(&mut self, pid: Option<i32>, port: Option<i32>) {
        self.status = InstanceStatus::Running;
        self.pid = pid;
        self.port = port;
        self.started_at = Some(Utc::now());
        self.last_heartbeat = Some(Utc::now());
        self.updated_at = Some(Utc::now());
    }

    pub fn mark_stopped(&mut self) {
        self.status = InstanceStatus::Stopped;
        self.pid = None;
        self.updated_at = Some(Utc::now());
    }

    pub fn mark_error(&mut self) {
        self.status = InstanceStatus::Error;
        self.updated_at = Some(Utc::now());
    }

    pub fn update_heartbeat(&mut self) {
        self.last_heartbeat = Some(Utc::now());
        self.updated_at = Some(Utc::now());
    }

    pub fn soft_delete(&mut self) {
        self.deleted_at = Some(Utc::now());
        self.updated_at = Some(Utc::now());
    }

    pub fn is_running(&self) -> bool {
        matches!(self.status, InstanceStatus::Running)
    }
}
