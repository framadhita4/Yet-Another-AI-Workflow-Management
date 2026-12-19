"""Google Sheets plugin for Tidepool/YAWM.

Read, write, append, and manage data in Google Spreadsheets via a Google Service Account.

Dependencies:
    pip install -r requirements.txt

Configuration:
    The credential `service_account_json` must be configured in Tidepool
    (Settings -> Plugins -> Google Sheets). It should contain the full JSON content
    of a Google Cloud service account key file.

Permissions:
    The service account must be granted at least:
    - Viewer access to read spreadsheets (`read_range`, `batch_get_ranges`, `get_spreadsheet_info`)
    - Editor access to write to spreadsheets (`write_range`, `append_rows`, `clear_range`, `add_sheet`)
    - For `create_spreadsheet`, the service account creates and owns the spreadsheet.
      To view it in your browser, share the created spreadsheet ID/URL with your personal Google account.
"""
from __future__ import annotations

import csv
import io
import json
import os
from typing import Any

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from yawm_sdk import Plugin, ToolResult, tool

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]


def _format_http_error(exc: HttpError) -> str:
    """Extract a user-friendly error message from a Google API HttpError."""
    status_code = getattr(exc.resp, "status", "unknown")
    try:
        content = json.loads(exc.content.decode("utf-8")) if hasattr(exc, "content") else {}
        err = content.get("error", {})
        message = err.get("message") or str(exc)
        return f"Google Sheets API error ({status_code}): {message}"
    except Exception:
        return f"Google Sheets API error ({status_code}): {exc}"


def _get_service(credentials_json: str):
    """Build an authenticated Sheets API client from raw service account JSON."""
    try:
        info = json.loads(credentials_json)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid service_account_json credentials: {exc}") from exc

    creds = service_account.Credentials.from_service_account_info(info, scopes=SCOPES)
    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def _parse_values(raw: Any) -> list[list[Any]]:
    """Convert raw input into a 2-D array of values.

    Supports:
    - Existing list of lists: [["A", "B"], [1, 2]]
    - List of dicts (converted to headers + rows): [{"col1": 1, "col2": 2}]
    - Flat list of scalars: ["Alice", 95] -> [["Alice", 95]]
    - JSON string representing any of the above
    - CSV or TSV string formatted with lines and commas/tabs
    """
    if raw is None:
        return []

    if isinstance(raw, (list, tuple)):
        items = list(raw)
        if not items:
            return []
        if isinstance(items[0], (list, tuple)):
            return [list(r) for r in items]
        if isinstance(items[0], dict):
            # Extract headers from first row
            headers = list(items[0].keys())
            rows = [headers]
            for item in items:
                if isinstance(item, dict):
                    rows.append([item.get(h, "") for h in headers])
                else:
                    rows.append([item])
            return rows
        # Flat list -> single row
        return [items]

    if isinstance(raw, dict):
        headers = list(raw.keys())
        return [headers, [raw.get(h, "") for h in headers]]

    text = str(raw).strip()
    if not text:
        return []

    # Try parsing as JSON first
    if text.startswith(("[", "{")):
        try:
            parsed = json.loads(text)
            return _parse_values(parsed)
        except json.JSONDecodeError:
            pass

    # Fallback to CSV / TSV parsing
    delimiter = "\t" if "\t" in text and "," not in text else ","
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    return [row for row in reader if any(cell.strip() for cell in row)]


def _parse_list(raw: Any) -> list[str]:
    """Parse comma-separated strings or JSON lists into a list of strings."""
    if raw is None:
        return []
    if isinstance(raw, (list, tuple)):
        return [str(x).strip() for x in raw if str(x).strip()]
    text = str(raw).strip()
    if not text:
        return []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except json.JSONDecodeError:
            pass
    return [item.strip() for item in text.split(",") if item.strip()]


class GoogleSheetsPlugin(Plugin):
    """YAWM tool plugin for Google Spreadsheets."""

    def _service(self) -> Any:
        cred = os.environ.get("CREDENTIAL_SERVICE_ACCOUNT_JSON", "").strip()
        if not cred:
            # Check fallback to GOOGLE_APPLICATION_CREDENTIALS
            gac = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
            if gac:
                if os.path.isfile(gac):
                    with open(gac, "r", encoding="utf-8") as f:
                        cred = f.read().strip()
                elif gac.startswith("{"):
                    cred = gac

        if not cred:
            raise RuntimeError(
                "Credential 'service_account_json' is not configured. "
                "Please configure your Google Cloud Service Account JSON key in "
                "Tidepool -> Settings -> Plugins -> Google Sheets."
            )
        return _get_service(cred)

    @tool(name="read_range")
    def read_range(self, spreadsheet_id: str, range: str) -> ToolResult:
        """Return the values in *range* as a 2-D list."""
        try:
            result = (
                self._service()
                .spreadsheets()
                .values()
                .get(spreadsheetId=spreadsheet_id, range=range)
                .execute()
            )
            values = result.get("values", [])
            max_cols = max((len(r) for r in values), default=0)
            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "range": result.get("range", range),
                    "values": values,
                    "row_count": len(values),
                    "column_count": max_cols,
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error reading range: {exc}")

    @tool(name="write_range")
    def write_range(
        self,
        spreadsheet_id: str,
        range: str,
        values: Any,
        value_input_option: str = "USER_ENTERED",
    ) -> ToolResult:
        """Overwrite *range* with *values* (JSON array, list of dicts, or CSV)."""
        try:
            parsed = _parse_values(values)
            body = {"values": parsed}
            result = (
                self._service()
                .spreadsheets()
                .values()
                .update(
                    spreadsheetId=spreadsheet_id,
                    range=range,
                    valueInputOption=value_input_option,
                    body=body,
                )
                .execute()
            )
            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "updated_range": result.get("updatedRange"),
                    "updated_rows": result.get("updatedRows", 0),
                    "updated_columns": result.get("updatedColumns", 0),
                    "updated_cells": result.get("updatedCells", 0),
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error writing range: {exc}")

    @tool(name="append_rows")
    def append_rows(
        self,
        spreadsheet_id: str,
        range: str,
        values: Any,
        value_input_option: str = "USER_ENTERED",
    ) -> ToolResult:
        """Append rows after the last row with data in the given sheet or range."""
        try:
            parsed = _parse_values(values)
            body = {"values": parsed}
            result = (
                self._service()
                .spreadsheets()
                .values()
                .append(
                    spreadsheetId=spreadsheet_id,
                    range=range,
                    valueInputOption=value_input_option,
                    insertDataOption="INSERT_ROWS",
                    body=body,
                )
                .execute()
            )
            updates = result.get("updates", {})
            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "updated_range": updates.get("updatedRange"),
                    "updated_rows": updates.get("updatedRows", 0),
                    "updated_cells": updates.get("updatedCells", 0),
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error appending rows: {exc}")

    @tool(name="clear_range")
    def clear_range(self, spreadsheet_id: str, range: str) -> ToolResult:
        """Delete all values in *range* (formatting is preserved)."""
        try:
            result = (
                self._service()
                .spreadsheets()
                .values()
                .clear(spreadsheetId=spreadsheet_id, range=range, body={})
                .execute()
            )
            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "cleared_range": result.get("clearedRange", range),
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error clearing range: {exc}")

    @tool(name="create_spreadsheet")
    def create_spreadsheet(self, title: str, sheet_names: Any = None) -> ToolResult:
        """Create a new Google Spreadsheet with an optional list of initial sheet names."""
        try:
            sheets_list = _parse_list(sheet_names)
            body: dict[str, Any] = {
                "properties": {"title": title},
            }
            if sheets_list:
                body["sheets"] = [{"properties": {"title": s}} for s in sheets_list]

            result = self._service().spreadsheets().create(body=body).execute()
            spreadsheet_id = result.get("spreadsheetId", "")
            spreadsheet_url = result.get(
                "spreadsheetUrl",
                f"https://docs.google.com/spreadsheets/d/{spreadsheet_id}/edit",
            )
            created_sheets = [
                s.get("properties", {}).get("title")
                for s in result.get("sheets", [])
                if s.get("properties", {}).get("title")
            ]

            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "title": result.get("properties", {}).get("title", title),
                    "spreadsheet_url": spreadsheet_url,
                    "sheets": created_sheets,
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error creating spreadsheet: {exc}")

    @tool(name="get_spreadsheet_info")
    def get_spreadsheet_info(self, spreadsheet_id: str) -> ToolResult:
        """Fetch metadata, locale, and worksheet tabs for a Google Spreadsheet."""
        try:
            result = (
                self._service()
                .spreadsheets()
                .get(spreadsheetId=spreadsheet_id)
                .execute()
            )
            props = result.get("properties", {})
            sheets_meta = []
            for s in result.get("sheets", []):
                sprops = s.get("properties", {})
                grid = sprops.get("gridProperties", {})
                sheets_meta.append(
                    {
                        "sheet_id": sprops.get("sheetId"),
                        "title": sprops.get("title"),
                        "index": sprops.get("index", 0),
                        "row_count": grid.get("rowCount", 0),
                        "column_count": grid.get("columnCount", 0),
                    }
                )

            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "title": props.get("title", ""),
                    "locale": props.get("locale", ""),
                    "time_zone": props.get("timeZone", ""),
                    "spreadsheet_url": result.get(
                        "spreadsheetUrl",
                        f"https://docs.google.com/spreadsheets/d/{spreadsheet_id}/edit",
                    ),
                    "total_sheets": len(sheets_meta),
                    "sheets": sheets_meta,
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error getting spreadsheet info: {exc}")

    @tool(name="add_sheet")
    def add_sheet(
        self,
        spreadsheet_id: str,
        title: str,
        rows: Any = 1000,
        columns: Any = 26,
    ) -> ToolResult:
        """Add a new worksheet tab to an existing spreadsheet."""
        try:
            row_count = int(rows) if rows is not None else 1000
            col_count = int(columns) if columns is not None else 26
            body = {
                "requests": [
                    {
                        "addSheet": {
                            "properties": {
                                "title": title,
                                "gridProperties": {
                                    "rowCount": row_count,
                                    "columnCount": col_count,
                                },
                            }
                        }
                    }
                ]
            }
            result = (
                self._service()
                .spreadsheets()
                .batchUpdate(spreadsheetId=spreadsheet_id, body=body)
                .execute()
            )
            replies = result.get("replies", [{}])
            added_sheet_props = replies[0].get("addSheet", {}).get("properties", {})
            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "sheet_id": added_sheet_props.get("sheetId"),
                    "title": added_sheet_props.get("title", title),
                    "index": added_sheet_props.get("index"),
                    "row_count": added_sheet_props.get("gridProperties", {}).get("rowCount", row_count),
                    "column_count": added_sheet_props.get("gridProperties", {}).get("columnCount", col_count),
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error adding sheet: {exc}")

    @tool(name="batch_get_ranges")
    def batch_get_ranges(self, spreadsheet_id: str, ranges: Any) -> ToolResult:
        """Read multiple cell ranges from a spreadsheet in a single API call."""
        try:
            range_list = _parse_list(ranges)
            if not range_list:
                return ToolResult(error="At least one range must be provided")

            result = (
                self._service()
                .spreadsheets()
                .values()
                .batchGet(spreadsheetId=spreadsheet_id, ranges=range_list)
                .execute()
            )
            value_ranges = []
            for vr in result.get("valueRanges", []):
                vals = vr.get("values", [])
                value_ranges.append(
                    {
                        "range": vr.get("range", ""),
                        "values": vals,
                        "row_count": len(vals),
                    }
                )

            return ToolResult(
                data={
                    "spreadsheet_id": spreadsheet_id,
                    "total_ranges": len(value_ranges),
                    "value_ranges": value_ranges,
                }
            )
        except HttpError as exc:
            return ToolResult(error=_format_http_error(exc))
        except Exception as exc:
            return ToolResult(error=f"Error in batch get ranges: {exc}")


if __name__ == "__main__":
    GoogleSheetsPlugin().run()
