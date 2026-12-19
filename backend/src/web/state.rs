use std::sync::Arc;

use crate::application::ports::external::google_token_verifier::GoogleTokenVerifier;
use crate::application::ports::repositories::app_repository::AppRepository;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::application::ports::repositories::plugin_instance_repository::PluginInstanceRepository;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::repositories::plugin_webhook_token_repository::PluginWebhookTokenRepository;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::application::ports::services::daemon_client_service::DaemonClientService;
use crate::application::ports::services::document_parser::DocumentParser;
use crate::application::ports::services::embedding_service::EmbeddingService;
use crate::application::ports::services::encryption_service::EncryptionService;
use crate::application::ports::services::llm_service::LlmService;
use crate::application::ports::services::password_hasher::PasswordHasher;
use crate::application::ports::services::plugin_package_store::PluginPackageStore;
use crate::application::ports::services::plugin_runtime_token_service::PluginRuntimeTokenService;
use crate::application::ports::services::signing_service::SigningService;
use crate::application::ports::services::temp_file_store::TempFileStore;
use crate::application::ports::services::token_service::TokenService;
use crate::infrastructure::persistence::auth::diesel_refresh_token_repository::DieselRefreshTokenRepository;
use crate::infrastructure::persistence::auth::diesel_user_repository::DieselUserRepository;
use crate::infrastructure::persistence::plugins::diesel_catalog_plugin_repository::DieselCatalogPluginRepository;
use crate::infrastructure::persistence::plugins::diesel_plugin_credential_repository::DieselPluginCredentialRepository;
use crate::infrastructure::persistence::plugins::diesel_plugin_instance_repository::DieselPluginInstanceRepository;
use crate::infrastructure::persistence::plugins::diesel_plugin_repository::DieselPluginRepository;
use crate::infrastructure::services::auth::argon2_password_service::Argon2PasswordService;
use crate::infrastructure::services::auth::google_id_token_verifier::GoogleIdTokenVerifier;
use crate::infrastructure::services::auth::jwt_token_service::JwtTokenService;

/// Server-side AI provider selection (from env). Used to decide when per-user OpenAI keys apply.
#[derive(Clone)]
pub struct KnowledgeAiRuntime {
    pub embedding_provider: String,
    pub llm_provider: String,
    pub embedding_model: String,
    pub embedding_dimensions: usize,
}

#[derive(Clone)]
pub struct AppStateGeneric<U, H, G, R, T, Pl, Cat, Pc, Pi>
where
    U: UserRepository,
    H: PasswordHasher,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
    Pl: PluginRepository,
    Cat: CatalogPluginRepository,
    Pc: PluginCredentialRepository,
    Pi: PluginInstanceRepository,
{
    pub users: Arc<U>,
    pub hasher: Arc<H>,
    pub google: Arc<G>,
    pub refresh_tokens: Arc<R>,
    pub tokens: Arc<T>,
    pub refresh_token_days: i64,
    pub encryption: Arc<dyn EncryptionService>,
    pub plugins: Arc<Pl>,
    pub catalog_plugins: Arc<Cat>,
    pub plugin_credentials: Arc<Pc>,
    pub plugin_instances: Arc<Pi>,
    pub daemon_client: Arc<dyn DaemonClientService>,
    pub signing: Arc<dyn SigningService>,
    pub package_store: Arc<dyn PluginPackageStore>,
    pub temp_file_store: Arc<dyn TempFileStore>,
    pub plugin_runtime_tokens: Arc<dyn PluginRuntimeTokenService>,
    pub public_api_url: String,
    pub webhook_tokens: Arc<dyn PluginWebhookTokenRepository>,
    pub http_client: reqwest::Client,
    pub apps: Arc<dyn AppRepository>,
    pub app_workflows: Arc<dyn AppWorkflowRepository>,
    pub knowledge_collections: Arc<dyn KnowledgeCollectionRepository>,
    pub knowledge_documents: Arc<dyn KnowledgeDocumentRepository>,
    pub knowledge_chunks: Arc<dyn KnowledgeChunkRepository>,
    pub embedding_service: Arc<dyn EmbeddingService>,
    pub llm_service: Arc<dyn LlmService>,
    pub document_parser: Arc<dyn DocumentParser>,
    pub knowledge_ai_runtime: KnowledgeAiRuntime,
}

pub type AppState = AppStateGeneric<
    DieselUserRepository,
    Argon2PasswordService,
    GoogleIdTokenVerifier,
    DieselRefreshTokenRepository,
    JwtTokenService,
    DieselPluginRepository,
    DieselCatalogPluginRepository,
    DieselPluginCredentialRepository,
    DieselPluginInstanceRepository,
>;

impl<U, H, G, R, T, Pl, Cat, Pc, Pi> AppStateGeneric<U, H, G, R, T, Pl, Cat, Pc, Pi>
where
    U: UserRepository,
    H: PasswordHasher,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
    Pl: PluginRepository,
    Cat: CatalogPluginRepository,
    Pc: PluginCredentialRepository,
    Pi: PluginInstanceRepository,
{
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        users: Arc<U>,
        hasher: Arc<H>,
        google: Arc<G>,
        refresh_tokens: Arc<R>,
        tokens: Arc<T>,
        refresh_token_days: i64,
        encryption: Arc<dyn EncryptionService>,
        plugins: Arc<Pl>,
        catalog_plugins: Arc<Cat>,
        plugin_credentials: Arc<Pc>,
        plugin_instances: Arc<Pi>,
        daemon_client: Arc<dyn DaemonClientService>,
        signing: Arc<dyn SigningService>,
        package_store: Arc<dyn PluginPackageStore>,
        temp_file_store: Arc<dyn TempFileStore>,
        plugin_runtime_tokens: Arc<dyn PluginRuntimeTokenService>,
        public_api_url: String,
        webhook_tokens: Arc<dyn PluginWebhookTokenRepository>,
        apps: Arc<dyn AppRepository>,
        app_workflows: Arc<dyn AppWorkflowRepository>,
        knowledge_collections: Arc<dyn KnowledgeCollectionRepository>,
        knowledge_documents: Arc<dyn KnowledgeDocumentRepository>,
        knowledge_chunks: Arc<dyn KnowledgeChunkRepository>,
        embedding_service: Arc<dyn EmbeddingService>,
        llm_service: Arc<dyn LlmService>,
        document_parser: Arc<dyn DocumentParser>,
        knowledge_ai_runtime: KnowledgeAiRuntime,
    ) -> Self {
        Self {
            users,
            hasher,
            google,
            refresh_tokens,
            tokens,
            refresh_token_days,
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
            public_api_url,
            webhook_tokens,
            http_client: reqwest::Client::new(),
            apps,
            app_workflows,
            knowledge_collections,
            knowledge_documents,
            knowledge_chunks,
            embedding_service,
            llm_service,
            document_parser,
            knowledge_ai_runtime,
        }
    }
}
