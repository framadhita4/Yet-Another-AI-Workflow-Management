use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct PluginModelDto {
    pub id: String,
    pub name: String,
    pub category: String,
    pub tags: Vec<String>,
}
