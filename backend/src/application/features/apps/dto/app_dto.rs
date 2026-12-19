use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::domain::entities::app::App;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppDto {
    pub uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub app_type: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub initial_workflow_uuid: Option<Uuid>,
}

impl From<App> for AppDto {
    fn from(app: App) -> Self {
        Self {
            uuid: app.uuid,
            name: app.name,
            description: app.description,
            icon: app.icon,
            app_type: app.app_type,
            created_at: app.audit.created_at,
            updated_at: app.audit.updated_at,
            initial_workflow_uuid: None,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateAppRequestDto {
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateAppRequestDto {
    pub name: Option<String>,
    pub description: Option<Option<String>>,
    pub icon: Option<Option<String>>,
}

