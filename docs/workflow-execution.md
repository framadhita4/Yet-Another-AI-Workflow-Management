# Workflow execution

`POST /api/apps/{app_id}/workflows/execute` executes the submitted editor graph
and returns Server-Sent Events (`event: message`). A bearer token is required.
The request continues to accept `trigger_type`, `trigger_node_id`, `nodes`,
`edges`, `inputs`, `chat_message`, `chat_history`, `session_id`, and
`webhook_payload`.

The Rust application compiles the selected trigger's reachable branch into a
stable topological order. Every node waits for all its predecessors. Invalid
connections, duplicate IDs, cycles, dependencies on inactive branches, and
unsupported node types are rejected before execution. Disconnected branches
are not executed. Each run owns its variable/output state.

## Variables

Parameters may contain the editor's `@{reference}` syntax:

- `@{inputs.name}`: a supplied workflow input, available throughout the branch.
- `@{chat.message}`, `@{chat.history}`, `@{chat.session_id}`: chat context.
- `@{payload.user.name}`: a nested webhook payload field.
- `@{node_a:port_response}`: an ancestor's completed output.
- `@{node_a:port_response.items.0.name}`: nested object/array access.

A standalone token preserves its JSON type. For example, `"@{inputs.enabled}"`
resolves to the boolean `false` when that is the input value. Tokens embedded
in text interpolate strings directly and other types as compact JSON. Arrays
and objects in parameters are resolved recursively. Returned data is never
interpreted again as a template. Missing values, future node outputs, and sibling
branch outputs fail the current node; explicit JSON null remains a valid value.

Connections also pass data through source and target port IDs (`sourceHandle` /
`targetHandle`, with `data.sourcePortId` / `data.targetPortId` as fallbacks).
Only one connection may supply a target port.

## Supported nodes

- Manual trigger: inputs on `port_out`.
- Chat trigger: message on `port_message`; bounded history and session ID remain
  accessible through the `chat` namespace.
- Webhook trigger: submitted sample payload on `port_payload`.
- Delay: waits for the configured duration/unit and forwards `port_in` to
  `port_out`.
- LLM: resolves `prompt` and `systemPrompt`, or uses connected `port_prompt`;
  accepts connected `port_context`, includes configured chat history, and emits
  `port_response`. Generation settings are passed to the provider. JSON object
  responses are parsed before becoming downstream variables.
- Condition: evaluates ordered `if` / `else_if` / `else` rule groups and emits
  the input on only the selected output port. Nodes reachable solely through an
  unselected port emit `WorkerSkipped` and do not run.
- Loop: accepts an array (or an object containing an `items` array) on
  `port_array`, applies `maxIterations` and an optional sequential termination
  condition, and emits the selected items on `port_item` and `port_done`.
- Response: resolves `response` template parameter with variable references or
  forwards connected `port_in`, emits `port_response`. Emits `AssistantMessage`
  in chat workflows.

LLM execution currently uses one provider per run: `yawm:openai` / `openai`
with the authenticated user's stored OpenAI key, or the server-configured LLM
provider (for example Ollama). Other providers and node kinds—including code,
tools, knowledge retrieval, and subworkflows—return explicit validation errors.
They are not treated as successful passthrough nodes.

## Events and failure behavior

Events retain `step`, `event_type`, `worker_id`, and `message` and optionally
include an `outputs` object keyed by output port ID:

1. `Started`
2. `WorkerStarted` and `WorkerCompleted` for each executed node
3. `WorkerSkipped` for nodes reachable only through an inactive condition port
4. `AssistantMessage` for terminal LLM nodes in chat workflows
5. `Finished` only after the whole selected branch succeeds

A runtime failure produces `WorkerFailed` with the node ID and message, then
closes the stream without `Finished` or executing later nodes. Graph/request
validation errors return the normal HTTP validation error before SSE starts.
The stream drives execution directly; disconnecting drops the pending node
future and prevents later nodes from starting. Already performed provider work
cannot be undone. Outputs are streamed to the caller and are not persisted.

Run the focused backend tests with `cargo test -p backend workflows`.
