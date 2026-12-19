use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ChunkModeDto {
    General,
    ParentChild,
    Recursive,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PreviewChunksRequestDto {
    pub mode: ChunkModeDto,
    pub source_kind: PreviewSourceKindDto,
    pub text: Option<String>,
    pub file_uuid: Option<Uuid>,
    pub max_chunk_length: usize,
    #[serde(default)]
    pub delimiter: String,
    pub chunk_overlap: usize,
    #[serde(default)]
    pub parent_chunk_size: usize,
    #[serde(default)]
    pub parent_chunk_overlap: usize,
    #[serde(default)]
    pub child_chunk_size: usize,
    #[serde(default)]
    pub child_chunk_overlap: usize,
    #[serde(default)]
    pub replace_consecutive_spaces: bool,
    #[serde(default)]
    pub remove_urls_and_emails: bool,
    #[serde(default)]
    pub preserve_structure: bool,
    #[serde(default)]
    pub separators: Vec<String>,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PreviewSourceKindDto {
    Text,
    File,
}

#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum PreviewChunkItemDto {
    Text {
        content: String,
    },
    ParentChild {
        parent: String,
        children: Vec<String>,
    },
}

#[derive(Debug, Serialize)]
pub struct PreviewChunksResponseDto {
    pub chunks: Vec<PreviewChunkItemDto>,
    pub estimated_chunk_total: usize,
}
