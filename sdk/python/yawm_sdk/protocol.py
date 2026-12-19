"""JSON-RPC 2.0 over newline-delimited stdin/stdout (one object per line)."""

from __future__ import annotations

import json
import sys
import traceback
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from yawm_sdk.plugin import Plugin


def run_stdio_loop(plugin: Plugin) -> None:
    """Read JSON-RPC requests from stdin; write one JSON object per line to stdout."""
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError:
            _write(
                {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {"code": -32700, "message": "Parse error"},
                }
            )
            continue

        req_id = req.get("id")
        method = req.get("method")
        try:
            if method == "execute_tool":
                params = req.get("params") or {}
                tool = params.get("tool")
                inputs = params.get("inputs") or {}
                if not tool:
                    raise ValueError("missing params.tool")
                result = plugin.dispatch_tool(str(tool), dict(inputs)).to_json()
                _write({"jsonrpc": "2.0", "id": req_id, "result": result})
            elif method == "on_webhook":
                payload = (req.get("params") or {}).get("payload")
                result = plugin.dispatch_webhook(payload).to_json()
                _write({"jsonrpc": "2.0", "id": req_id, "result": result})
            else:
                _write(
                    {
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": {"code": -32601, "message": "Method not found"},
                    }
                )
        except Exception as e:  # noqa: BLE001 — surface to client
            traceback.print_exc(file=sys.stderr)
            _write(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32000, "message": str(e)},
                }
            )


def _write(obj: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()
