"""Call back into YAWM (LLM proxy) using env-injected credentials."""

from __future__ import annotations

import os
from typing import Any

import httpx


class LlmClient:
    """
    OpenAI-style ``/v1/chat/completions`` via YAWM's internal proxy.

    Requires ``YAWM_API_URL``, ``YAWM_PLUGIN_TOKEN``; use header
    ``X-YAWM-Llm-Plugin`` with the target model-provider plugin UUID.
    """

    def __init__(
        self,
        *,
        base_url: str | None = None,
        plugin_token: str | None = None,
    ) -> None:
        self._base = (base_url or os.environ.get("YAWM_API_URL", "")).rstrip("/")
        self._token = plugin_token or os.environ.get("YAWM_PLUGIN_TOKEN", "")

    def chat_completions(
        self,
        body: dict[str, Any],
        *,
        llm_plugin_uuid: str,
        timeout_s: float = 120.0,
    ) -> dict[str, Any]:
        url = f"{self._base}/api/internal/plugin-proxy/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._token}",
            "Content-Type": "application/json",
            "X-YAWM-Llm-Plugin": llm_plugin_uuid,
        }
        with httpx.Client(timeout=timeout_s) as client:
            r = client.post(url, json=body, headers=headers)
            r.raise_for_status()
            return r.json()
