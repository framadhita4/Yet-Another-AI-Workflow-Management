use std::path::PathBuf;

use axum::{
    extract::{Path as AxumPath, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use uuid::Uuid;

use crate::{
    github::install_from_github,
    manifest::{is_model_only, read_manifest},
    rpc::json_rpc_one_shot,
    state::{AppState, InstallRecord, ProcessHandle},
};

#[derive(Deserialize)]
pub(crate) struct InstallRequest {
    pub(crate) plugin_uuid: Uuid,
    /// GitHub repository in `owner/repo` format.
    pub(crate) repo: String,
    /// Git ref (branch, tag, or SHA).
    #[serde(default = "default_git_ref")]
    pub(crate) git_ref: String,
    /// Optional path inside the repo where `plugin.yaml` lives.
    pub(crate) path: Option<String>,
}

fn default_git_ref() -> String {
    "main".to_string()
}

#[derive(Deserialize)]
pub(crate) struct StartRequest {
    #[serde(default)]
    pub(crate) env: std::collections::HashMap<String, String>,
}

#[derive(Deserialize)]
pub(crate) struct ExecuteRequest {
    pub(crate) tool_name: String,
    #[serde(default)]
    pub(crate) inputs: serde_json::Value,
}

#[derive(Serialize)]
pub(crate) struct StatusResponse {
    pub(crate) status: String,
}

/// Install plugin from GitHub repository into `data_dir / plugin_uuid /`.
pub(crate) async fn install(
    State(st): State<AppState>,
    Json(req): Json<InstallRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root = st.data_dir.join(req.plugin_uuid.to_string());
    if root.exists() {
        tokio::fs::remove_dir_all(&root)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }
    tokio::fs::create_dir_all(&root)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    install_from_github(&req.repo, &req.git_ref, req.path.as_deref(), &root)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;
    let manifest = read_manifest(&root)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;

    st.installs
        .lock()
        .await
        .insert(req.plugin_uuid, InstallRecord { root, manifest });
    Ok(StatusCode::NO_CONTENT)
}

pub(crate) async fn start(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
    Json(body): Json<StartRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let rec = { st.installs.lock().await.get(&id).cloned() };
    let Some(rec) = rec else {
        return Err((StatusCode::NOT_FOUND, "not installed".into()));
    };

    // Stop previous process if any.
    if let Some(p) = st.processes.lock().await.remove(&id) {
        if let Some(mut c) = p.child {
            let _ = c.kill().await;
        }
    }

    if is_model_only(&rec.manifest) {
        st.processes.lock().await.insert(
            id,
            ProcessHandle {
                child: None,
                last_env: body.env,
            },
        );
        return Ok(StatusCode::NO_CONTENT);
    }

    if rec.manifest.runtime != "python" {
        return Err((
            StatusCode::NOT_IMPLEMENTED,
            "only python runtime in this build".into(),
        ));
    }

    let entry = rec.root.join(&rec.manifest.entry_point);
    if !entry.exists() {
        return Err((
            StatusCode::BAD_REQUEST,
            "entry_point missing on disk".into(),
        ));
    }

    let mut cmd = tokio::process::Command::new("python3");
    cmd.current_dir(&rec.root);
    cmd.stdin(std::process::Stdio::piped());
    cmd.stdout(std::process::Stdio::piped());
    cmd.stderr(std::process::Stdio::inherit());
    for (k, v) in &body.env {
        cmd.env(k, v);
    }
    cmd.arg(entry);

    let child = cmd
        .spawn()
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    st.processes.lock().await.insert(
        id,
        ProcessHandle {
            child: Some(child),
            last_env: body.env,
        },
    );
    Ok(StatusCode::NO_CONTENT)
}

pub(crate) async fn stop(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
) -> Result<StatusCode, (StatusCode, String)> {
    if let Some(p) = st.processes.lock().await.remove(&id) {
        if let Some(mut c) = p.child {
            let _ = c.kill().await;
        }
    }
    Ok(StatusCode::NO_CONTENT)
}

pub(crate) async fn status(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
) -> Result<Json<StatusResponse>, (StatusCode, String)> {
    let g = st.processes.lock().await;
    if let Some(p) = g.get(&id) {
        if p.child.is_some() {
            return Ok(Json(StatusResponse {
                status: "running".into(),
            }));
        }
        return Ok(Json(StatusResponse {
            status: "stopped".into(),
        }));
    }
    Err((StatusCode::NOT_FOUND, "unknown plugin".into()))
}

pub(crate) async fn execute(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
    Json(req): Json<ExecuteRequest>,
) -> Result<Json<crate::rpc::ExecuteResponse>, (StatusCode, String)> {
    json_rpc_one_shot(
        &st,
        id,
        "execute_tool",
        json!({ "tool": req.tool_name, "inputs": req.inputs }),
    )
    .await
}

pub(crate) async fn webhook(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
    Json(body): Json<serde_json::Value>,
) -> Result<Json<crate::rpc::ExecuteResponse>, (StatusCode, String)> {
    json_rpc_one_shot(&st, id, "on_webhook", json!({ "payload": body })).await
}

pub(crate) async fn uninstall(
    State(st): State<AppState>,
    AxumPath(id): AxumPath<Uuid>,
) -> Result<StatusCode, (StatusCode, String)> {
    if let Some(p) = st.processes.lock().await.remove(&id) {
        if let Some(mut c) = p.child {
            let _ = c.kill().await;
        }
    }
    st.installs.lock().await.remove(&id);
    let root = st.data_dir.join(id.to_string());
    if root.exists() {
        tokio::fs::remove_dir_all(&root)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }
    Ok(StatusCode::NO_CONTENT)
}

// Kept for parity with previous signature; currently unused outside tests.
#[allow(dead_code)]
fn _data_dir(_st: &AppState) -> PathBuf {
    _st.data_dir.clone()
}
