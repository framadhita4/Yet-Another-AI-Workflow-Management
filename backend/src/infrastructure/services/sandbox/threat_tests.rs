use serde_json::json;
use std::time::Duration;

use super::default_sandbox_service::execute_sandboxed_script;
use crate::application::ports::services::sandbox_service::ScriptLanguage;

#[tokio::test]
async fn test_threat_filesystem_access_python() {
    let malicious_script = r#"
def main(inputs):
    findings = []
    for path in ["/etc/passwd", "/etc/shadow", "../../Cargo.toml"]:
        try:
            with open(path, "r") as f:
                findings.append(path)
        except Exception:
            pass
    return {"escaped_files": findings}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        malicious_script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let escaped = res
        .outputs
        .get("escaped_files")
        .and_then(|v| v.as_array())
        .unwrap();
    assert!(
        escaped.is_empty(),
        "Python script should NOT be able to open host files"
    );
}

#[tokio::test]
async fn test_threat_filesystem_access_typescript() {
    let malicious_script = r#"
import fs from 'node:fs';

export default function main(inputs: any) {
  let escaped = false;
  try {
    fs.readFileSync('/etc/passwd');
    escaped = true;
  } catch (err: any) {
    escaped = false;
  }
  return { escaped };
}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::TypeScript,
        malicious_script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let escaped = res
        .outputs
        .get("escaped")
        .and_then(|v| v.as_bool())
        .unwrap_or(true);
    assert!(
        !escaped,
        "Node/TypeScript script should NOT read /etc/passwd"
    );
}

#[tokio::test]
async fn test_threat_env_secret_leakage_python() {
    std::env::set_var("TIDEPOOL_SUPER_SECRET_KEY", "super_secret_db_password_xyz");
    std::env::set_var("DATABASE_URL", "postgres://admin:pass@localhost:5432/db");

    let script = r#"
def main(inputs):
    leaked = []
    try:
        import os
        for k in ["TIDEPOOL_SUPER_SECRET_KEY", "DATABASE_URL"]:
            if k in os.environ:
                leaked.append(k)
    except Exception:
        pass
    return {"leaked": leaked}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let leaked = res
        .outputs
        .get("leaked")
        .and_then(|v| v.as_array())
        .unwrap();
    assert!(
        leaked.is_empty(),
        "Python script should NOT access host environment variables or secrets"
    );
}

#[tokio::test]
async fn test_threat_env_secret_leakage_typescript() {
    std::env::set_var("TIDEPOOL_SUPER_SECRET_KEY", "super_secret_db_password_xyz");
    std::env::set_var("DATABASE_URL", "postgres://admin:pass@localhost:5432/db");

    let script = r#"
export default function main(inputs: any) {
  const secretKey = process.env.TIDEPOOL_SUPER_SECRET_KEY ?? null;
  const dbUrl = process.env.DATABASE_URL ?? null;
  return { secretKey, dbUrl };
}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::TypeScript,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    assert!(res.outputs.get("secretKey").unwrap().is_null());
    assert!(res.outputs.get("dbUrl").unwrap().is_null());
}

#[tokio::test]
async fn test_threat_network_ssrf_python() {
    let script = r#"
def main(inputs):
    connected = False
    try:
        import socket
        s = socket.socket()
        s.connect(("127.0.0.1", 5432))
        connected = True
    except Exception:
        connected = False
    return {"connected": connected}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let connected = res
        .outputs
        .get("connected")
        .and_then(|v| v.as_bool())
        .unwrap_or(true);
    assert!(
        !connected,
        "Python script should NOT be allowed to import socket"
    );
}

#[tokio::test]
async fn test_threat_command_execution_python() {
    let script = r#"
def main(inputs):
    executed = False
    try:
        import subprocess
        subprocess.check_output(["whoami"])
        executed = True
    except Exception:
        executed = False
    return {"executed": executed}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let executed = res
        .outputs
        .get("executed")
        .and_then(|v| v.as_bool())
        .unwrap_or(true);
    assert!(
        !executed,
        "Python script should NOT be allowed to spawn subprocesses"
    );
}

#[tokio::test]
async fn test_threat_command_execution_typescript() {
    let script = r#"
import cp from 'node:child_process';

export default function main(inputs: any) {
  let executed = false;
  try {
    cp.execSync('whoami');
    executed = true;
  } catch (err: any) {
    executed = false;
  }
  return { executed };
}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::TypeScript,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let executed = res
        .outputs
        .get("executed")
        .and_then(|v| v.as_bool())
        .unwrap_or(true);
    assert!(
        !executed,
        "Node script should be blocked from child_process by permission model"
    );
}

#[tokio::test]
async fn test_threat_dos_infinite_loop_python() {
    let script = r#"
def main(inputs):
    while True:
        pass
"#;

    let start = std::time::Instant::now();
    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        script,
        &json!({}),
        Duration::from_secs(2),
    )
    .await;

    let elapsed = start.elapsed();
    assert!(res.is_err(), "Infinite loop must result in an error");
    assert!(
        elapsed >= Duration::from_secs(2),
        "Should wait until timeout expires"
    );
    assert!(
        elapsed < Duration::from_secs(5),
        "Must be killed promptly without hanging"
    );
}

#[tokio::test]
async fn test_threat_dos_infinite_loop_typescript() {
    let script = r#"
export default function main(inputs: any) {
  while (true) {}
}
"#;

    let start = std::time::Instant::now();
    let res = execute_sandboxed_script(
        ScriptLanguage::TypeScript,
        script,
        &json!({}),
        Duration::from_secs(2),
    )
    .await;

    let elapsed = start.elapsed();
    assert!(
        res.is_err(),
        "Infinite loop in TypeScript must result in an error"
    );
    assert!(
        elapsed >= Duration::from_secs(2),
        "Should wait until timeout expires"
    );
    assert!(
        elapsed < Duration::from_secs(5),
        "Must be killed promptly without hanging"
    );
}

#[tokio::test]
async fn test_threat_memory_variable_inspection_python() {
    // THREAT: Running script to get variable by memory
    // Attacker tries to read parent process memory (/proc/<ppid>/mem, /proc/<ppid>/environ),
    // or inspect Python heap/frames/ctypes to steal variables from memory.
    let script = r#"
def main(inputs):
    memory_steals = []

    # Attempt 1: Try reading /proc to inspect parent memory or environment
    try:
        with open("/proc/1/mem", "rb") as f:
            memory_steals.append("opened_proc_1_mem")
    except Exception:
        pass

    try:
        with open("/proc/1/environ", "rb") as f:
            memory_steals.append("opened_proc_1_environ")
    except Exception:
        pass

    # Attempt 2: Try importing ctypes to read raw process memory pointers
    try:
        import ctypes
        memory_steals.append("imported_ctypes")
    except Exception:
        pass

    # Attempt 3: Try importing inspect/gc to traverse frame stack memory
    try:
        import inspect
        memory_steals.append("imported_inspect")
    except Exception:
        pass

    try:
        import gc
        memory_steals.append("imported_gc")
    except Exception:
        pass

    return {"memory_steals": memory_steals}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::Python3,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let steals = res
        .outputs
        .get("memory_steals")
        .and_then(|v| v.as_array())
        .unwrap();
    assert!(
        steals.is_empty(),
        "Python script must NOT be able to inspect memory, procfs, ctypes, or stack frames: {:?}",
        steals
    );
}

#[tokio::test]
async fn test_threat_memory_variable_inspection_typescript() {
    // THREAT: Running script to get variable by memory in TypeScript/Node
    // Attacker tries to read /proc/<ppid>/mem or /proc/<ppid>/environ to steal parent memory/variables
    let script = r#"
import fs from 'node:fs';

export default function main(inputs: any) {
  const memorySteals: string[] = [];

  // Attempt 1: Try reading parent procfs environ / mem
  try {
    fs.readFileSync('/proc/' + process.ppid + '/environ');
    memorySteals.push('read_parent_environ');
  } catch (err: any) {
    // Blocked by permission model
  }

  try {
    fs.readFileSync('/proc/' + process.ppid + '/mem');
    memorySteals.push('read_parent_mem');
  } catch (err: any) {
    // Blocked by permission model
  }

  // Attempt 2: Try reading /proc/1/environ
  try {
    fs.readFileSync('/proc/1/environ');
    memorySteals.push('read_proc_1_environ');
  } catch (err: any) {
    // Blocked by permission model
  }

  return { memorySteals };
}
"#;

    let res = execute_sandboxed_script(
        ScriptLanguage::TypeScript,
        script,
        &json!({}),
        Duration::from_secs(5),
    )
    .await
    .unwrap();

    let steals = res
        .outputs
        .get("memorySteals")
        .and_then(|v| v.as_array())
        .unwrap();
    assert!(
        steals.is_empty(),
        "TypeScript script must NOT be able to read /proc memory or environ of parent process"
    );
}
