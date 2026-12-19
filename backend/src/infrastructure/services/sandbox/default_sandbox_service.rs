use async_trait::async_trait;
use serde_json::{json, Value};
use std::path::Path;
use std::time::Duration;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::sandbox_service::{
    SandboxExecutionResult, SandboxService, ScriptLanguage,
};

#[derive(Default, Clone)]
pub struct DefaultSandboxService;

impl DefaultSandboxService {
    pub fn new() -> Self {
        Self
    }
}

#[async_trait]
impl SandboxService for DefaultSandboxService {
    async fn execute(
        &self,
        language: ScriptLanguage,
        code: &str,
        inputs: &Value,
        timeout: Duration,
    ) -> Result<SandboxExecutionResult, AppError> {
        execute_sandboxed_script(language, code, inputs, timeout).await
    }
}

const PYTHON_RUNNER_SCRIPT: &str = r#"import json
import builtins
import sys

ALLOWED_MODULES = {
    "math", "json", "re", "datetime", "random", "string",
    "collections", "itertools", "functools", "heapq", "bisect",
    "hashlib", "base64", "decimal", "fractions", "statistics"
}

_real_import = builtins.__import__

def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".")[0]
    if root not in ALLOWED_MODULES:
        raise ImportError(f"Import of module '{name}' is restricted for security")
    return _real_import(name, globals, locals, fromlist, level)

builtins.__import__ = _safe_import

for mod in list(sys.modules.keys()):
    if mod in {"os", "posix", "nt", "subprocess", "socket", "ctypes", "shutil", "urllib", "inspect", "gc", "threading", "multiprocessing"}:
        del sys.modules[mod]

with _real_import("builtins").open("inputs.json", "r", encoding="utf-8") as f:
    _inputs = json.load(f)

with _real_import("builtins").open("user_code.py", "r", encoding="utf-8") as f:
    _user_code = f.read()

_real_open = builtins.open

def _restricted_open(*args, **kwargs):
    raise PermissionError("Direct file access is disabled in this sandbox")

builtins.open = _restricted_open

_user_globals = {
    "__builtins__": builtins,
    "__name__": "__main__",
    "inputs": _inputs,
}

exec(_user_code, _user_globals)

if "main" in _user_globals and callable(_user_globals["main"]):
    try:
        _out = _user_globals["main"](_inputs)
    except TypeError:
        _out = _user_globals["main"]()
else:
    _out = _user_globals.get("result", _inputs)

with _real_open("outputs.json", "w", encoding="utf-8") as f:
    json.dump(_out if isinstance(_out, dict) else {"result": _out}, f)
"#;

const NODE_RUNNER_SCRIPT: &str = r#"import fs from 'node:fs';

let inputs = {};
try {
  inputs = JSON.parse(fs.readFileSync('inputs.json', 'utf-8'));
} catch (e) {
  inputs = {};
}

let mod;
try {
  mod = await import('./user_code.ts');
} catch (e) {
  try {
    mod = await import('./user_code.js');
  } catch (e2) {
    throw e;
  }
}

let out;
if (typeof mod.default === 'function') {
  out = await mod.default(inputs);
} else if (typeof mod.main === 'function') {
  out = await mod.main(inputs);
} else if (mod.result !== undefined) {
  out = { result: mod.result };
} else {
  out = inputs;
}

fs.writeFileSync('outputs.json', JSON.stringify(typeof out === 'object' && out !== null ? out : { result: out }));
"#;

pub async fn execute_sandboxed_script(
    language: ScriptLanguage,
    code: &str,
    inputs: &Value,
    timeout_duration: Duration,
) -> Result<SandboxExecutionResult, AppError> {
    let sandbox_id = Uuid::new_v4();
    let sandbox_dir = std::env::temp_dir().join(format!("tp_sandbox_{}", sandbox_id));
    tokio::fs::create_dir_all(&sandbox_dir)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to create sandbox directory: {e}")))?;

    let input_bytes = serde_json::to_vec(inputs).unwrap_or_else(|_| b"{}".to_vec());
    if let Err(e) = tokio::fs::write(sandbox_dir.join("inputs.json"), input_bytes).await {
        let _ = tokio::fs::remove_dir_all(&sandbox_dir).await;
        return Err(AppError::Infra(anyhow::anyhow!(
            "Failed to write inputs.json: {e}"
        )));
    }

    let result = match language {
        ScriptLanguage::Python3 => run_python_sandbox(&sandbox_dir, code, timeout_duration).await,
        ScriptLanguage::JavaScript | ScriptLanguage::TypeScript => {
            run_node_sandbox(&sandbox_dir, code, timeout_duration).await
        }
    };

    let _ = tokio::fs::remove_dir_all(&sandbox_dir).await;
    result
}

async fn run_python_sandbox(
    sandbox_dir: &Path,
    code: &str,
    timeout_duration: Duration,
) -> Result<SandboxExecutionResult, AppError> {
    tokio::fs::write(sandbox_dir.join("user_code.py"), code)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to write user_code.py: {e}")))?;
    tokio::fs::write(sandbox_dir.join("runner.py"), PYTHON_RUNNER_SCRIPT)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to write runner.py: {e}")))?;

    let mut cmd = tokio::process::Command::new("python3");
    cmd.arg("runner.py").current_dir(sandbox_dir).env_clear();

    if let Ok(path) = std::env::var("PATH") {
        cmd.env("PATH", path);
    }

    cmd.stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    let child = cmd
        .spawn()
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to spawn python3: {e}")))?;

    let output = match tokio::time::timeout(timeout_duration, child.wait_with_output()).await {
        Ok(Ok(out)) => out,
        Ok(Err(e)) => {
            return Err(AppError::Infra(anyhow::anyhow!(
                "Failed waiting for python3: {e}"
            )))
        }
        Err(_) => {
            return Err(AppError::Infra(anyhow::anyhow!(
                "Python script timed out after {}s",
                timeout_duration.as_secs()
            )));
        }
    };

    let stdout_str = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr_str = String::from_utf8_lossy(&output.stderr).to_string();

    let output_file = sandbox_dir.join("outputs.json");
    if tokio::fs::try_exists(&output_file).await.unwrap_or(false) {
        if let Ok(content) = tokio::fs::read(&output_file).await {
            if let Ok(parsed) = serde_json::from_slice::<Value>(&content) {
                return Ok(SandboxExecutionResult {
                    outputs: parsed,
                    stdout: stdout_str,
                    stderr: stderr_str,
                });
            }
        }
    }

    if !output.status.success() {
        return Err(AppError::Infra(anyhow::anyhow!(
            "Python script failed (code: {:?}): {}",
            output.status.code(),
            stderr_str.trim()
        )));
    }

    Ok(SandboxExecutionResult {
        outputs: json!({}),
        stdout: stdout_str,
        stderr: stderr_str,
    })
}

async fn run_node_sandbox(
    sandbox_dir: &Path,
    code: &str,
    timeout_duration: Duration,
) -> Result<SandboxExecutionResult, AppError> {
    tokio::fs::write(sandbox_dir.join("user_code.ts"), code)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to write user_code.ts: {e}")))?;
    tokio::fs::write(sandbox_dir.join("runner.mjs"), NODE_RUNNER_SCRIPT)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to write runner.mjs: {e}")))?;

    let mut cmd = tokio::process::Command::new("node");
    cmd.arg("--permission")
        .arg(format!("--allow-fs-read={}", sandbox_dir.display()))
        .arg(format!("--allow-fs-write={}", sandbox_dir.display()))
        .arg("--experimental-strip-types")
        .arg("runner.mjs")
        .current_dir(sandbox_dir)
        .env_clear();

    if let Ok(path) = std::env::var("PATH") {
        cmd.env("PATH", path);
    }

    cmd.stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    let child = cmd
        .spawn()
        .map_err(|e| AppError::Infra(anyhow::anyhow!("Failed to spawn node: {e}")))?;

    let output = match tokio::time::timeout(timeout_duration, child.wait_with_output()).await {
        Ok(Ok(out)) => out,
        Ok(Err(e)) => {
            return Err(AppError::Infra(anyhow::anyhow!(
                "Failed waiting for node: {e}"
            )))
        }
        Err(_) => {
            return Err(AppError::Infra(anyhow::anyhow!(
                "Node/TypeScript script timed out after {}s",
                timeout_duration.as_secs()
            )));
        }
    };

    let stdout_str = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr_str = String::from_utf8_lossy(&output.stderr).to_string();

    let output_file = sandbox_dir.join("outputs.json");
    if tokio::fs::try_exists(&output_file).await.unwrap_or(false) {
        if let Ok(content) = tokio::fs::read(&output_file).await {
            if let Ok(parsed) = serde_json::from_slice::<Value>(&content) {
                return Ok(SandboxExecutionResult {
                    outputs: parsed,
                    stdout: stdout_str,
                    stderr: stderr_str,
                });
            }
        }
    }

    if !output.status.success() {
        return Err(AppError::Infra(anyhow::anyhow!(
            "Node/TypeScript script failed (code: {:?}): {}",
            output.status.code(),
            stderr_str.trim()
        )));
    }

    Ok(SandboxExecutionResult {
        outputs: json!({}),
        stdout: stdout_str,
        stderr: stderr_str,
    })
}
