use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::chunking::dto::preview_chunks_dto::{
    ChunkModeDto, PreviewChunksRequestDto,
};

pub(super) fn validate_preview_chunking_params(
    request: &PreviewChunksRequestDto,
) -> Result<(), AppError> {
    match request.mode {
        ChunkModeDto::ParentChild => {
            if request.parent_chunk_size == 0 || request.child_chunk_size == 0 {
                return Err(AppError::Validation(
                    "parent and child chunk sizes must be greater than 0".into(),
                ));
            }
            if request.parent_chunk_overlap >= request.parent_chunk_size {
                return Err(AppError::Validation(
                    "parent_chunk_overlap must be less than parent_chunk_size".into(),
                ));
            }
            if request.child_chunk_overlap >= request.child_chunk_size {
                return Err(AppError::Validation(
                    "child_chunk_overlap must be less than child_chunk_size".into(),
                ));
            }
            if request.child_chunk_size > request.parent_chunk_size {
                return Err(AppError::Validation(
                    "child_chunk_size must not exceed parent_chunk_size".into(),
                ));
            }
        }
        ChunkModeDto::General | ChunkModeDto::Recursive => {
            if request.max_chunk_length == 0 {
                return Err(AppError::Validation(
                    "max_chunk_length must be greater than 0".into(),
                ));
            }
            if request.chunk_overlap >= request.max_chunk_length {
                return Err(AppError::Validation(
                    "chunk_overlap must be less than max_chunk_length".into(),
                ));
            }
        }
    }
    Ok(())
}
