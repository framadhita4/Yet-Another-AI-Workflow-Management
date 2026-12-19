"""Example tool plugin using yawm-sdk (install with: pip install -e ../../sdk/python)."""
from __future__ import annotations

from yawm_sdk import Plugin, ToolResult, tool


class WebScraperPlugin(Plugin):
    @tool(name="scrape_url")
    def scrape_url(self, url: str, format: str = "markdown") -> ToolResult:
        # Stub — replace with real fetch/parsing
        return ToolResult(content=f"stub scrape of {url} as {format}")


if __name__ == "__main__":
    WebScraperPlugin().run()
