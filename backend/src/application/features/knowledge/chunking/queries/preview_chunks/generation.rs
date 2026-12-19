use crate::application::features::knowledge::chunking::{
    dto::preview_chunks_dto::{
        ChunkModeDto, PreviewChunkItemDto, PreviewChunksRequestDto, PreviewChunksResponseDto,
    },
    strategies::{
        general::chunk_general, parent_child::chunk_parent_child, recursive::chunk_recursive,
    },
    text_utils::decode_separator_escapes,
};

const MAX_PREVIEW_CHUNKS: usize = 10;

pub(super) fn generate_preview(
    text: &str,
    request: &PreviewChunksRequestDto,
) -> PreviewChunksResponseDto {
    let separators: Vec<String> = request
        .separators
        .iter()
        .map(|separator| decode_separator_escapes(separator))
        .collect();
    match request.mode {
        ChunkModeDto::General => from_text_chunks(chunk_general(
            text,
            request.max_chunk_length,
            request.chunk_overlap,
            &request.delimiter,
        )),
        ChunkModeDto::Recursive => from_text_chunks(chunk_recursive(
            text,
            request.max_chunk_length,
            request.chunk_overlap,
            &separators,
        )),
        ChunkModeDto::ParentChild => {
            let groups = chunk_parent_child(
                text,
                request.parent_chunk_size,
                request.parent_chunk_overlap,
                request.child_chunk_size,
                request.child_chunk_overlap,
                &separators,
            );
            let estimated_chunk_total = groups
                .iter()
                .flat_map(|group| &group.children)
                .filter(|child| !child.trim().is_empty())
                .count();
            let chunks = groups
                .into_iter()
                .take(MAX_PREVIEW_CHUNKS)
                .map(|group| PreviewChunkItemDto::ParentChild {
                    parent: group.parent,
                    children: group.children,
                })
                .collect();
            PreviewChunksResponseDto {
                chunks,
                estimated_chunk_total,
            }
        }
    }
}

fn from_text_chunks(raw: Vec<String>) -> PreviewChunksResponseDto {
    let estimated_chunk_total = raw.iter().filter(|chunk| !chunk.trim().is_empty()).count();
    let chunks = raw
        .into_iter()
        .filter(|chunk| !chunk.trim().is_empty())
        .take(MAX_PREVIEW_CHUNKS)
        .map(|content| PreviewChunkItemDto::Text { content })
        .collect();
    PreviewChunksResponseDto {
        chunks,
        estimated_chunk_total,
    }
}
