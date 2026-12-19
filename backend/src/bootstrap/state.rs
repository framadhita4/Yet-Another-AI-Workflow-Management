use std::sync::Arc;

use crate::application::cqrs::CommandHandler;
use crate::application::features::plugins::commands::sync_catalog::{
    SyncCatalogCommand, SyncCatalogCommandHandler,
};
use crate::bootstrap::config::AppConfig;
use crate::infrastructure::persistence::app_db::AppDb;
use crate::infrastructure::persistence::apps::diesel_app_repository::DieselAppRepository;
use crate::infrastructure::persistence::auth::{
    diesel_refresh_token_repository::DieselRefreshTokenRepository,
    diesel_user_repository::DieselUserRepository,
};
use crate::infrastructure::persistence::knowledge::{
    diesel_knowledge_chunk_repository::DieselKnowledgeChunkRepository,
    diesel_knowledge_collection_repository::DieselKnowledgeCollectionRepository,
    diesel_knowledge_document_repository::DieselKnowledgeDocumentRepository,
};
use crate::infrastructure::persistence::plugins::{
    diesel_catalog_plugin_repository::DieselCatalogPluginRepository,
    diesel_plugin_credential_repository::DieselPluginCredentialRepository,
    diesel_plugin_instance_repository::DieselPluginInstanceRepository,
    diesel_plugin_repository::DieselPluginRepository,
    diesel_plugin_webhook_token_repository::DieselPluginWebhookTokenRepository,
};
use crate::infrastructure::persistence::workflows::diesel_app_workflow_repository::DieselAppWorkflowRepository;
use crate::infrastructure::services::auth::{
    argon2_password_service::Argon2PasswordService,
    google_id_token_verifier::GoogleIdTokenVerifier, jwt_token_service::JwtTokenService,
};
use crate::infrastructure::services::daemon::http_daemon_client::{
    HttpDaemonClientService, NoopDaemonClientService,
};
use crate::infrastructure::services::document_parser::default_document_parser::DefaultDocumentParser;
use crate::infrastructure::services::embedding::ollama_embedding_service::OllamaEmbeddingService;
use crate::infrastructure::services::embedding::openai_embedding_service::OpenAiEmbeddingService;
use crate::infrastructure::services::encryption::aes_gcm_service::AesGcmEncryptionService;
use crate::infrastructure::services::llm::ollama_llm_service::OllamaLlmService;
use crate::infrastructure::services::llm::openai_llm_service::OpenAiLlmService;
use crate::infrastructure::services::plugin_storage::FilePluginStorage;
use crate::infrastructure::services::signing::ed25519_signing_service::{
    AlwaysUnsignedService, Ed25519SigningService,
};
use crate::infrastructure::services::temp_file_storage::file_temp_file_storage::FileTempFileStorage;
use crate::web::state::AppState;

pub async fn build_state(config: &AppConfig) -> Result<Arc<AppState>, anyhow::Error> {
    let db = AppDb::connect(&config.database_url).await?;

    let users = Arc::new(DieselUserRepository::new(db.pool.clone()));
    let refresh_tokens = Arc::new(DieselRefreshTokenRepository::new(db.pool.clone()));
    let plugins = Arc::new(DieselPluginRepository::new(db.pool.clone()));
    let catalog_plugins = Arc::new(DieselCatalogPluginRepository::new(db.pool.clone()));
    let plugin_credentials = Arc::new(DieselPluginCredentialRepository::new(db.pool.clone()));
    let plugin_instances = Arc::new(DieselPluginInstanceRepository::new(db.pool.clone()));
    let webhook_tokens = Arc::new(DieselPluginWebhookTokenRepository::new(db.pool.clone()));

    let sync_handler = SyncCatalogCommandHandler::new(catalog_plugins.clone());
    let sync_result = sync_handler
        .handle(SyncCatalogCommand {
            synced_by: "bootstrap".into(),
        })
        .await?;
    tracing::info!(
        synced = sync_result.synced_count,
        slugs = ?sync_result.slugs,
        "plugin catalog synced from git manifests"
    );

    let hasher = Arc::new(Argon2PasswordService::new());
    let google = Arc::new(GoogleIdTokenVerifier::new(
        config.google_client_id.clone(),
        config.google_client_secret.clone(),
    ));

    let jwt = Arc::new(JwtTokenService::new(
        &config.jwt_secret,
        config.jwt_expiration_hours,
    )?);
    let tokens = jwt.clone();
    let plugin_runtime_tokens: Arc<
        dyn crate::application::ports::services::plugin_runtime_token_service::PluginRuntimeTokenService,
    > = jwt;

    let encryption: Arc<
        dyn crate::application::ports::services::encryption_service::EncryptionService,
    > = Arc::new(AesGcmEncryptionService::from_hex_key(
        &config.encryption_key,
    )?);

    std::fs::create_dir_all(&config.plugin_package_dir).map_err(|e| {
        anyhow::anyhow!(
            "create PLUGIN_PACKAGE_DIR ({}): {e}",
            config.plugin_package_dir
        )
    })?;
    let package_store: Arc<
        dyn crate::application::ports::services::plugin_package_store::PluginPackageStore,
    > = Arc::new(FilePluginStorage::new(&config.plugin_package_dir));

    std::fs::create_dir_all(&config.temp_upload_dir)
        .map_err(|e| anyhow::anyhow!("create TEMP_UPLOAD_DIR ({}): {e}", config.temp_upload_dir))?;
    let temp_file_store: Arc<
        dyn crate::application::ports::services::temp_file_store::TempFileStore,
    > = Arc::new(FileTempFileStorage::new(&config.temp_upload_dir));

    let apps: Arc<dyn crate::application::ports::repositories::app_repository::AppRepository> =
        Arc::new(DieselAppRepository::new(db.pool.clone()));

    let app_workflows: Arc<
        dyn crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository,
    > = Arc::new(DieselAppWorkflowRepository::new(db.pool.clone()));

    let knowledge_collections: Arc<
        dyn crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository,
    > = Arc::new(DieselKnowledgeCollectionRepository::new(db.pool.clone()));
    let knowledge_documents: Arc<
        dyn crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository,
    > = Arc::new(DieselKnowledgeDocumentRepository::new(db.pool.clone()));
    let knowledge_chunks: Arc<
        dyn crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository,
    > = Arc::new(DieselKnowledgeChunkRepository::new(db.pool.clone()));

    let daemon_client: Arc<
        dyn crate::application::ports::services::daemon_client_service::DaemonClientService,
    > = if let Some(daemon_url) = config.daemon_url.clone() {
        Arc::new(HttpDaemonClientService::new(daemon_url))
    } else {
        tracing::warn!("DAEMON_URL not set — using no-op daemon client");
        Arc::new(NoopDaemonClientService)
    };

    let signing: Arc<dyn crate::application::ports::services::signing_service::SigningService> =
        if let Some(pubkey_hex) = config.plugin_signing_public_key.clone() {
            match Ed25519SigningService::from_hex(&pubkey_hex) {
                Ok(svc) => Arc::new(svc),
                Err(e) => {
                    tracing::warn!(
                        error = ?e,
                        "invalid PLUGIN_SIGNING_PUBLIC_KEY — using no-op signing"
                    );
                    Arc::new(AlwaysUnsignedService)
                }
            }
        } else {
            Arc::new(AlwaysUnsignedService)
        };

    let embedding_service: Arc<
        dyn crate::application::ports::services::embedding_service::EmbeddingService,
    > = match config.embedding_provider.as_str() {
        "ollama" => Arc::new(OllamaEmbeddingService::new(
            config.ollama_base_url.clone(),
            config.embedding_model.clone(),
            config.embedding_dimensions,
        )),
        _ => Arc::new(OpenAiEmbeddingService::new(
            String::new(),
            config.embedding_model.clone(),
            config.embedding_dimensions,
        )),
    };

    let llm_service: Arc<dyn crate::application::ports::services::llm_service::LlmService> =
        match config.llm_provider.as_str() {
            "ollama" => Arc::new(OllamaLlmService::new(config.ollama_base_url.clone())),
            _ => Arc::new(OpenAiLlmService::new(String::new())),
        };

    let document_parser: Arc<
        dyn crate::application::ports::services::document_parser::DocumentParser,
    > = Arc::new(DefaultDocumentParser::new());

    Ok(Arc::new(AppState::new(
        users,
        hasher,
        google,
        refresh_tokens,
        tokens,
        config.refresh_token_days,
        encryption,
        plugins,
        catalog_plugins,
        plugin_credentials,
        plugin_instances,
        daemon_client,
        signing,
        package_store,
        temp_file_store,
        plugin_runtime_tokens,
        config.public_api_url.clone(),
        webhook_tokens,
        apps,
        app_workflows,
        knowledge_collections,
        knowledge_documents,
        knowledge_chunks,
        embedding_service,
        llm_service,
        document_parser,
        crate::web::state::KnowledgeAiRuntime {
            embedding_provider: config.embedding_provider.clone(),
            llm_provider: config.llm_provider.clone(),
            embedding_model: config.embedding_model.clone(),
            embedding_dimensions: config.embedding_dimensions,
        },
    )))
}
