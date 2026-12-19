from __future__ import annotations

import inspect
from typing import Any, Callable, TypeVar

from yawm_sdk.types import ToolResult

F = TypeVar("F", bound=Callable[..., Any])


def tool(*, name: str | None = None) -> Callable[[F], F]:
    """Mark a method as an exposed tool (JSON-RPC method ``execute_tool``)."""

    def deco(fn: F) -> F:
        setattr(fn, "_yawm_tool_name", name or fn.__name__)
        return fn

    return deco


class Plugin:
    """Base class for YAWM Python plugins (stdin/stdout JSON-RPC)."""

    def __init__(self) -> None:
        self._tools: dict[str, Any] = {}
        self._register_tools()

    def _register_tools(self) -> None:
        for attr in dir(self.__class__):
            if attr.startswith("_"):
                continue
            fn = getattr(self, attr)
            if not callable(fn):
                continue
            raw = getattr(fn, "__func__", fn)
            tname = getattr(raw, "_yawm_tool_name", None)
            if tname:
                self._tools[str(tname)] = fn

    def dispatch_tool(self, tool: str, inputs: dict[str, Any]) -> ToolResult:
        fn = self._tools.get(tool)
        if fn is None:
            raise ValueError(f"unknown tool: {tool}")
        sig = inspect.signature(fn)
        kwargs: dict[str, Any] = {}
        for key, val in (inputs or {}).items():
            if key in sig.parameters:
                kwargs[key] = val
        res = fn(**kwargs)
        if isinstance(res, ToolResult):
            return res
        if res is None:
            return ToolResult()
        return ToolResult(content=res)

    def dispatch_webhook(self, payload: Any) -> ToolResult:
        wh = getattr(self, "on_webhook", None)
        if callable(wh):
            out = wh(payload)
            if isinstance(out, ToolResult):
                return out
            if out is None:
                return ToolResult()
            return ToolResult(content=out)
        return ToolResult(data={"ok": True})

    def run(self) -> None:
        """Enter the JSON-RPC stdin/stdout loop (blocking)."""
        from yawm_sdk.protocol import run_stdio_loop

        run_stdio_loop(self)
