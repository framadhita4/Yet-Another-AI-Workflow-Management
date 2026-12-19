use axum::{http::StatusCode, Json};
use serde::Serialize;
use serde_json::json;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use uuid::Uuid;

use crate::state::AppState;

#[derive(Serialize)]
pub(crate) struct ExecuteResponse {
    pub(crate) result: serde_json::Value,
}

pub(crate) async fn json_rpc_one_shot(
    st: &AppState,
    id: Uuid,
    method: &str,
    params: serde_json::Value,
) -> Result<Json<ExecuteResponse>, (StatusCode, String)> {
    let mut g = st.processes.lock().await;
    let ph = g
        .get_mut(&id)
        .ok_or((StatusCode::NOT_FOUND, "not running".into()))?;
    let child = ph.child.as_mut().ok_or((
        StatusCode::BAD_REQUEST,
        "no process for this plugin type".into(),
    ))?;

    let req = json!({
        "jsonrpc": "2.0",
        "id": 1i64,
        "method": method,
        "params": params
    });
    let line = format!("{req}\n");

    let stdin = child
        .stdin
        .as_mut()
        .ok_or((StatusCode::INTERNAL_SERVER_ERROR, "no stdin".into()))?;
    let stdout = child
        .stdout
        .take()
        .ok_or((StatusCode::INTERNAL_SERVER_ERROR, "no stdout".into()))?;

    stdin
        .write_all(line.as_bytes())
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;

    // Read one JSON-RPC response line.
    let mut reader = BufReader::new(stdout);
    let mut out = String::new();
    reader
        .read_line(&mut out)
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;

    // Put stdout back so subsequent calls still work.
    child.stdout = Some(reader.into_inner());

    let val: serde_json::Value =
        serde_json::from_str(&out).map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
    let result = val
        .get("result")
        .cloned()
        .or_else(|| val.get("error").cloned())
        .unwrap_or(serde_json::Value::Null);
    Ok(Json(ExecuteResponse { result }))
}
