# Plugin reverse calls

Plugins call back into YAWM (e.g. LLM completion) through the main API, not the daemon.

- **Endpoint:** `POST {YAWM_API_URL}/api/internal/plugin-proxy/v1/chat/completions`
- **Format:** OpenAI-compatible chat completion request/response
- **Auth:** `Authorization: Bearer {YAWM_PLUGIN_TOKEN}` (JWT with `sub` = user, `yawm_plugin` = plugin UUID)

The user’s configured provider credentials (e.g. OpenAI API key) are resolved server-side; the plugin does not receive raw provider keys.
