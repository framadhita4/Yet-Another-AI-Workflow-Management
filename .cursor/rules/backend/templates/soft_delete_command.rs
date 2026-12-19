use uuid::Uuid;
use crate::application::cqrs::Command;

/// Template: replace `{EntityName}` with the actual entity name (PascalCase).
pub struct SoftDelete{EntityName}Command {
    pub uuid: Uuid,
    pub deleted_by: String,
}

impl Command for SoftDelete{EntityName}Command {}
