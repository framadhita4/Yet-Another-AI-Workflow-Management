# YAWM plugin daemon (`yawm-plugin-daemon`)

Internal HTTP service that manages the plugin **lifecycle and execution** for YAWM: it installs plugins from **GitHub repositories**, spawns **Python** tool processes, and speaks **JSON-RPC 2.0** over their stdin/stdout. It is meant to run beside the main API, not to be exposed on the public internet.

More detail on manifests and packages: [../docs/plugin-system/PLUGIN_YAML.md](../docs/plugin-system/PLUGIN_YAML.md).

## Build and run

From the **repository root** (workspace):

```bash
cargo run -p yawm-plugin-daemon
```

Or:

```bash
cd daemon
cargo run
```

On success you should see a log line such as: `plugin daemon listening on 127.0.0.1:3101`.

## Environment variables

| Variable          | Default                         | Description                                                                                      |
| ----------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `DAEMON_HOST`     | `127.0.0.1`                     | Address to bind the HTTP control API                                                             |
| `DAEMON_PORT`     | `3101`                          | Port for the HTTP control API                                                                    |
| `DAEMON_DATA_DIR` | `./data/daemon`                 | Directory for unpacked plugin trees (`{data_dir}/{plugin_uuid}/` with `plugin.yaml` and sources) |
| `DEBUG_TCP_PORT`  | (unset)                         | If set to a port number, starts an additional TCP listener for debug/echo (development)          |
| `RUST_LOG`        | `info` for `yawm_plugin_daemon` | Logging filter, e.g. `RUST_LOG=debug`                                                            |

## Main API

Point the YAWM backend at this daemon with:

```bash
export DAEMON_URL=http://127.0.0.1:3101
```

(Adjust host/port if you changed `DAEMON_HOST` / `DAEMON_PORT`.)

If `DAEMON_URL` is unset, the API may use a no-op daemon client (install/execute calls will not reach this process).

## HTTP API (control plane)

All paths are relative to the daemon base URL (e.g. `http://127.0.0.1:3101`).

| Method   | Path                    | Purpose                                                                                                              |
| -------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/plugins/install`      | Install from GitHub and register the plugin (body: `plugin_uuid`, `repo`, `git_ref`, optional `path`)              |
| `POST`   | `/plugins/{id}/start`   | Start the plugin process; optional JSON body `{ "env": { ... } }` (e.g. `TIDEPOOL_API_URL`, `TIDEPOOL_PLUGIN_TOKEN`) |
| `POST`   | `/plugins/{id}/stop`    | Stop the process                                                                                                     |
| `POST`   | `/plugins/{id}/execute` | Run a tool: body `tool_name`, `inputs` (JSON)                                                                        |
| `GET`    | `/plugins/{id}/status`  | Status JSON with `status` (e.g. `running`, `stopped`)                                                                |
| `POST`   | `/plugins/{id}/webhook` | Forward webhook payload to the plugin (`on_webhook` in the SDK)                                                      |
| `DELETE` | `/plugins/{id}`         | Stop if running, remove install directory under `DAEMON_DATA_DIR`                                                    |

`type: model_provider` plugins are treated as having **no** long-lived subprocess: start registers as running without a child process.

## Runtime requirements

- **Python tools:** `python3` must be on `PATH`. The manifest must set `runtime: python` and `entry_point` to a script under the unpacked tree (e.g. `main.py`).

## Security

Bind to `127.0.0.1` in production and rely on network isolation. This daemon is not a substitute for a full sandbox; it provides **process separation** from the main API.
