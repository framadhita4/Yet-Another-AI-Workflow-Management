from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, MutableMapping


@dataclass
class ToolResult:
    """Return value from a tool handler (serialized as JSON-RPC result)."""

    content: Any | None = None
    data: MutableMapping[str, Any] = field(default_factory=dict)
    error: str | None = None

    def to_json(self) -> dict[str, Any]:
        if self.error is not None:
            out: dict[str, Any] = {"error": self.error}
            if self.content is not None:
                out["content"] = self.content
            out.update(self.data)
            return out
        if self.content is not None:
            out: dict[str, Any] = {"content": self.content}
            out.update(self.data)
            return out
        if self.data:
            return dict(self.data)
        return {}

