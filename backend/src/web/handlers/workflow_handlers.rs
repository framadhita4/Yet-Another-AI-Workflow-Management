use std::convert::Infallible;
use std::sync::Arc;

use axum::{
    extract::{Path, State},
    response::sse::{Event, KeepAlive, Sse},
    Json,
};
use futures::{Stream, StreamExt};
use uuid::Uuid;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::commands::create_workflow::{
    CreateWorkflowCommand, CreateWorkflowCommandHandler,
};
use crate::application::features::workflows::commands::delete_workflow::{
    DeleteWorkflowCommand, DeleteWorkflowCommandHandler,
};
use crate::application::features::workflows::commands::update_workflow::{
    UpdateWorkflowCommand, UpdateWorkflowCommandHandler,
};
use crate::application::features::workflows::dto::{
    AppWorkflowDto, CreateWorkflowRequestDto, UpdateWorkflowRequestDto,
};
use crate::application::features::workflows::queries::get_workflow::{
    GetWorkflowQuery, GetWorkflowQueryHandler,
};
use crate::application::features::workflows::queries::list_workflows::{
    ListWorkflowsQuery, ListWorkflowsQueryHandler,
};
use crate::web::state::AppState;

pub async fn list_workflows(
    State(state): State<Arc<AppState>>,
    Path(app_id): Path<Uuid>,
) -> Result<Json<Vec<AppWorkflowDto>>, AppError> {
    let handler = ListWorkflowsQueryHandler::new(state.app_workflows.clone());
    handler
        .handle(ListWorkflowsQuery { app_uuid: app_id })
        .await
        .map(Json)
}

pub async fn get_workflow(
    State(state): State<Arc<AppState>>,
    Path((app_id, workflow_id)): Path<(Uuid, Uuid)>,
) -> Result<Json<AppWorkflowDto>, AppError> {
    let handler = GetWorkflowQueryHandler::new(state.app_workflows.clone());
    handler
        .handle(GetWorkflowQuery {
            app_uuid: app_id,
            workflow_uuid: workflow_id,
        })
        .await
        .map(Json)
}

pub async fn create_workflow(
    State(state): State<Arc<AppState>>,
    Path(app_id): Path<Uuid>,
    Json(req): Json<CreateWorkflowRequestDto>,
) -> Result<Json<AppWorkflowDto>, AppError> {
    let handler = CreateWorkflowCommandHandler::new(state.app_workflows.clone());
    handler
        .handle(CreateWorkflowCommand {
            app_uuid: app_id,
            request: req,
            created_by: "system".to_string(),
        })
        .await
        .map(Json)
}

pub async fn update_workflow(
    State(state): State<Arc<AppState>>,
    Path((app_id, workflow_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpdateWorkflowRequestDto>,
) -> Result<Json<AppWorkflowDto>, AppError> {
    let handler = UpdateWorkflowCommandHandler::new(state.app_workflows.clone());
    handler
        .handle(UpdateWorkflowCommand {
            app_uuid: app_id,
            workflow_uuid: workflow_id,
            request: req,
            updated_by: "system".to_string(),
        })
        .await
        .map(Json)
}

pub async fn delete_workflow(
    State(state): State<Arc<AppState>>,
    Path((app_id, workflow_id)): Path<(Uuid, Uuid)>,
) -> Result<(), AppError> {
    let handler = DeleteWorkflowCommandHandler::new(state.app_workflows.clone());
    handler
        .handle(DeleteWorkflowCommand {
            app_uuid: app_id,
            workflow_uuid: workflow_id,
            deleted_by: "system".to_string(),
        })
        .await
}

pub async fn execute_workflow(
    State(state): State<Arc<AppState>>,
    Path(app_id): Path<Uuid>,
    user: crate::web::middleware::auth_middleware::AuthUser,
    Json(payload): Json<
        crate::application::features::workflows::dto::execution_dto::WorkflowExecuteRequest,
    >,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, AppError> {
    use crate::application::features::knowledge::services::user_openai_api_key;
    use crate::application::features::workflows::execution::ExecutionPlan;
    use crate::application::ports::services::llm_service::LlmService;
    use crate::infrastructure::services::llm::openai_llm_service::OpenAiLlmService;

    let plan = ExecutionPlan::compile(payload)?;
    let providers = plan.llm_providers();
    let mut selected = None;
    for provider in &providers {
        let provider = provider.strip_prefix("yawm:").unwrap_or(provider);
        if provider != "openai" && provider != state.knowledge_ai_runtime.llm_provider {
            return Err(AppError::Validation(format!(
                "Unsupported workflow LLM provider: {provider}"
            )));
        }
        if selected.is_some_and(|previous| previous != provider) {
            return Err(AppError::Validation(
                "A workflow execution must use a single LLM provider".into(),
            ));
        }
        selected = Some(provider);
    }
    let llm: Arc<dyn LlmService> = if selected == Some("openai") {
        let key = user_openai_api_key(
            &state.plugin_credentials,
            &state.encryption,
            user.claims.user_uuid,
        )
        .await?
        .filter(|key| !key.is_empty())
        .ok_or_else(|| {
            AppError::Validation(
                "Configure your OpenAI plugin API key before executing this workflow".into(),
            )
        })?;
        Arc::new(OpenAiLlmService::new(key))
    } else {
        state.llm_service.clone()
    };
    tracing::info!(%app_id, "Executing workflow");
    // The runtime is polled by SSE, so dropping the connection cancels execution.
    let stream = plan.stream(llm).map(|payload| {
        Ok(Event::default()
            .event("message")
            .json_data(payload)
            .expect("workflow events contain only JSON-serializable values"))
    });
    Ok(Sse::new(stream).keep_alive(KeepAlive::new()))
}
