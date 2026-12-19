# yawm-sdk (Python)

Plugin SDK for [YAWM](https://github.com): JSON-RPC 2.0 over **stdin/stdout** (one JSON object per line), as consumed by `yawm-plugin-daemon`.

## Install (local / editable)

```bash
cd sdk/python
pip install -e .
```

## Minimal plugin

```python
from yawm_sdk import Plugin, tool, ToolResult

class DemoPlugin(Plugin):
    @tool(name="hello")
    def hello(self, name: str = "world") -> ToolResult:
        return ToolResult(content=f"Hello, {name}!")

if __name__ == "__main__":
    DemoPlugin().run()
```

## Reverse LLM call

```python
from yawm_sdk.reverse_client import LlmClient

client = LlmClient()
# Use the UUID of the installed model_provider row (e.g. yawm:openai).
client.chat_completions(
    {"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hi"}]},
    llm_plugin_uuid="00000000-0000-0000-0000-000000000000",
)
```

Environment (injected by the daemon on start): `YAWM_API_URL`, `YAWM_PLUGIN_TOKEN`, `YAWM_PLUGIN_UUID`.

See `docs/plugin-system/PLUGIN_YAML.md` in the repo root.
