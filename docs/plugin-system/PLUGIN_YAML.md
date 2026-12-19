# YAWM plugin package format

## `.tpkg` (YAWM package)

This project no longer installs plugins from `.tpkg` archives. Plugins are installed from **GitHub repositories** (tools/extensions/endpoints) or from **YAML manifests** (providers only).

## `plugin.yaml` schema


| Field                | Type                   | Required | Description                                    |
| -------------------- | ---------------------- | -------- | ---------------------------------------------- |
| `version`            | string (semver)        | yes      | Package version                                |
| `type`               | string                 | yes      | `tool`                                         |
| `name`               | string                 | yes      | Machine name (alphanumeric, hyphens)           |
| `label`              | map of locale → string | yes      | e.g. `en_US: "My Plugin"`                      |
| `description`        | map of locale → string | no       |                                                |
| `author`             | string                 | yes      |                                                |
| `icon`               | string                 | no       | filename inside package                        |
| `category`           | string                 | yes      | e.g. `llm`, `utility`, `data`, `communication` |
| `runtime`            | string                 | yes      | e.g. `python`, `node`, `binary`                |
| `entry_point`        | string                 | yes      | e.g. `main.py`                                 |
| `min_daemon_version` | string                 | no       | Minimum daemon version                         |
| `credentials`        | list                   | no       | See below                                      |
| `tools`              | list                   | no       | Tool definitions for the catalog UI            |


**Credential object:** `name`, `type` (`secret`  `string`), `label` (map), `required` (bool).

**Tool object:** `name`, `label`, `description`, `parameters` (name, type, required, default, `options` for enum), `output` (type).

### `model_provider` plugins

For `type: model_provider`, the manifest defines the provider's model catalog directly. Models are **not** fetched live from vendor APIs — they are read from the manifest at runtime.


| Field          | Type   | Required | Description                        |
| -------------- | ------ | -------- | ---------------------------------- |
| `display_name` | string | yes      | Human-readable provider name       |
| `models`       | list   | yes      | Model catalog (see below)          |
| `credentials`  | list   | yes      | At minimum an `api_key` credential |
| `embedding`    | object | when embedding models exist | Backend protocol configuration |


**Model object:** `id`, `name`, `category`, `tags`.

**Embedding object:** `protocol`, `endpoint`, and `credential`. Supported protocols are
`openai` (including compatible APIs), `cohere`, `voyage`, and `google-gemini`. The
`credential` value names the credential entry whose decrypted value is used as the API key.
Knowledge collections can select every enabled plugin model whose model `category` is
`embedding` and whose manifest includes this object.


| Field      | Type     | Required | Description                                             |
| ---------- | -------- | -------- | ------------------------------------------------------- |
| `id`       | string   | yes      | Model identifier used in workflow nodes and API calls   |
| `name`     | string   | yes      | Display name                                            |
| `category` | string   | yes      | e.g. `chat`, `embedding`, `image`                       |
| `tags`     | string[] | no       | Purpose tags, e.g. `fast`, `vision`, `function-calling` |


Example:

```yaml
version: "1.0.0"
type: model_provider
name: openai
display_name: "OpenAI"
description: "Connect your OpenAI API key to use GPT models"
credentials:
  - name: api_key
    type: secret
    label: "API Key"
    required: true
embedding:
  protocol: openai
  endpoint: "https://api.openai.com/v1/embeddings"
  credential: api_key
models:
  - id: gpt-4o
    name: "GPT-4o"
    category: chat
    tags: [vision, function-calling, latest]
  - id: text-embedding-3-large
    name: "text-embedding-3-large"
    category: embedding
    tags: [large, 3072-dim]
```

Builtin provider manifests live in the repo at `providers/*.yaml`. The backend embeds those files at compile time for built-in `yawm:*` model providers (`install_source = builtin`): API responses and model lists use the YAML-derived manifest, not the stale `manifest_json` stored in the database. After adding a new file under `providers/`, register it in `backend/src/application/features/plugins/provider_manifest.rs` (`builtin_model_provider_yaml`) and ensure a corresponding builtin row exists in migrations/seeds. Users can install additional providers via `POST /api/plugins/install-from-yaml` (multipart field `file`).

Tool plugins are installed from GitHub via `POST /api/plugins/install-from-github` (JSON body: `repo`, optional `git_ref`, optional `path`).

## JSON-RPC protocol (local runtime)

The plugin daemon spawns a subprocess and speaks **JSON-RPC 2.0** on **stdin/stdout** (one JSON object per line, newline-delimited).

- `execute_tool` — params: `tool: string`, `inputs: object`
- `on_webhook` — params: `payload: any` (when HTTP webhook is forwarded)

Responses return `result` as JSON or `error` with code/message.

## Environment (reverse calls & auth)

When the daemon starts a plugin process, it may set:

- `YAWM_API_URL` — base URL of the main API
- `YAWM_PLUGIN_TOKEN` — JWT for `POST /api/internal/plugin-proxy/v1/chat/completions`
- `YAWM_PLUGIN_UUID` — plugin instance UUID in the database

See [reverse proxy](REVERSE_CALLS.md) (same folder).
