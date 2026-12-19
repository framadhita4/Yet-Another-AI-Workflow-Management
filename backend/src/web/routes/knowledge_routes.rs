use std::sync::Arc;

use axum::{
    routing::{delete, get, post},
    Router,
};

use crate::web::handlers::knowledge_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        // Collections
        .route(
            "/api/knowledge/openai-prereq",
            get(knowledge_handlers::knowledge_openai_prereq),
        )
        .route(
            "/api/knowledge/collections",
            get(knowledge_handlers::list_collections).post(knowledge_handlers::create_collection),
        )
        .route(
            "/api/knowledge/collections/{uuid}",
            get(knowledge_handlers::get_collection)
                .put(knowledge_handlers::update_collection)
                .delete(knowledge_handlers::delete_collection),
        )
        // Documents
        .route(
            "/api/knowledge/collections/{collection_uuid}/documents",
            get(knowledge_handlers::list_documents),
        )
        .route(
            "/api/knowledge/documents",
            post(knowledge_handlers::add_document),
        )
        .route(
            "/api/knowledge/documents/parse",
            post(knowledge_handlers::parse_document),
        )
        .route(
            "/api/knowledge/documents/{uuid}",
            delete(knowledge_handlers::delete_document),
        )
        // Chunks
        .route(
            "/api/knowledge/chunks/search",
            post(knowledge_handlers::search_chunks),
        )
        .route(
            "/api/knowledge/chunks/preview",
            post(knowledge_handlers::preview_chunks),
        )
        // Q&A (RAG)
        .route(
            "/api/knowledge/collections/{uuid}/query",
            post(knowledge_handlers::query_knowledge),
        )
        .with_state(state)
}
