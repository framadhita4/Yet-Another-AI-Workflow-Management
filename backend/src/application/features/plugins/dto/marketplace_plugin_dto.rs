use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct MarketplacePluginDto {
    pub slug: String,
    pub name: String,
    pub display_name: String,
    pub description: Option<String>,
    pub author: String,
    pub version: String,
    pub plugin_type: String,
    pub category: String,
    pub icon_url: Option<String>,
    pub is_signed: bool,
    pub download_count: u64,
    pub tags: Vec<String>,
}
