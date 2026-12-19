"""Unit tests for GoogleSheetsPlugin."""
import unittest
from unittest.mock import MagicMock, patch

from googleapiclient.errors import HttpError
from httplib2 import Response

from main import (
    GoogleSheetsPlugin,
    _format_http_error,
    _parse_list,
    _parse_values,
)
from yawm_sdk import ToolResult


class TestGoogleSheetsPlugin(unittest.TestCase):
    def test_parse_values_json_2d(self):
        raw = '[["Name", "Score"], ["Alice", 95]]'
        res = _parse_values(raw)
        self.assertEqual(res, [["Name", "Score"], ["Alice", 95]])

    def test_parse_values_list_of_dicts(self):
        raw = [{"name": "Bob", "score": 90}, {"name": "Charlie", "score": 85}]
        res = _parse_values(raw)
        self.assertEqual(res, [["name", "score"], ["Bob", 90], ["Charlie", 85]])

    def test_parse_values_flat_list(self):
        raw = ["Header1", "Header2", "Header3"]
        res = _parse_values(raw)
        self.assertEqual(res, [["Header1", "Header2", "Header3"]])

    def test_parse_values_csv(self):
        raw = 'Name,City\nAlice,"New York, NY"\nBob,Seattle'
        res = _parse_values(raw)
        self.assertEqual(res, [["Name", "City"], ["Alice", "New York, NY"], ["Bob", "Seattle"]])

    def test_parse_values_empty(self):
        self.assertEqual(_parse_values(""), [])
        self.assertEqual(_parse_values(None), [])
        self.assertEqual(_parse_values([]), [])

    def test_parse_list(self):
        self.assertEqual(_parse_list("Sheet1, Sheet2,Sheet3"), ["Sheet1", "Sheet2", "Sheet3"])
        self.assertEqual(_parse_list('["SheetA", "SheetB"]'), ["SheetA", "SheetB"])
        self.assertEqual(_parse_list(["A", "B"]), ["A", "B"])
        self.assertEqual(_parse_list(""), [])

    def test_missing_credentials(self):
        plugin = GoogleSheetsPlugin()
        with patch.dict("os.environ", {}, clear=True):
            with self.assertRaises(RuntimeError) as ctx:
                plugin._service()
            self.assertIn("service_account_json", str(ctx.exception))

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_read_range_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.get.return_value.execute.return_value = {
            "range": "Sheet1!A1:B2",
            "values": [["Col1", "Col2"], ["Val1", "Val2"]],
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.read_range("test_sheet_id", "Sheet1!A1:B2")

        self.assertIsNone(result.error)
        self.assertEqual(result.data["spreadsheet_id"], "test_sheet_id")
        self.assertEqual(result.data["row_count"], 2)
        self.assertEqual(result.data["column_count"], 2)
        self.assertEqual(result.data["values"][0], ["Col1", "Col2"])

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_write_range_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.update.return_value.execute.return_value = {
            "updatedRange": "Sheet1!A1:B2",
            "updatedRows": 2,
            "updatedColumns": 2,
            "updatedCells": 4,
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.write_range("test_sheet_id", "Sheet1!A1:B2", [["A", "B"], [1, 2]])

        self.assertIsNone(result.error)
        self.assertEqual(result.data["updated_cells"], 4)
        self.assertEqual(result.data["updated_rows"], 2)

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_append_rows_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.append.return_value.execute.return_value = {
            "updates": {
                "updatedRange": "Sheet1!A3:B3",
                "updatedRows": 1,
                "updatedCells": 2,
            }
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.append_rows("test_sheet_id", "Sheet1!A1", [["New", "Row"]])

        self.assertIsNone(result.error)
        self.assertEqual(result.data["updated_rows"], 1)

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_clear_range_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.clear.return_value.execute.return_value = {
            "clearedRange": "Sheet1!A1:B10",
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.clear_range("test_sheet_id", "Sheet1!A1:B10")

        self.assertIsNone(result.error)
        self.assertEqual(result.data["cleared_range"], "Sheet1!A1:B10")

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_create_spreadsheet_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.create.return_value.execute.return_value = {
            "spreadsheetId": "new_sheet_123",
            "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/new_sheet_123/edit",
            "properties": {"title": "Sales 2026"},
            "sheets": [{"properties": {"title": "Q1"}}, {"properties": {"title": "Q2"}}],
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.create_spreadsheet("Sales 2026", sheet_names="Q1, Q2")

        self.assertIsNone(result.error)
        self.assertEqual(result.data["spreadsheet_id"], "new_sheet_123")
        self.assertEqual(result.data["title"], "Sales 2026")
        self.assertEqual(result.data["sheets"], ["Q1", "Q2"])

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_get_spreadsheet_info_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.get.return_value.execute.return_value = {
            "properties": {
                "title": "Inventory Tracker",
                "locale": "en_US",
                "timeZone": "Asia/Jakarta",
            },
            "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/sheet_abc/edit",
            "sheets": [
                {
                    "properties": {
                        "sheetId": 0,
                        "title": "Overview",
                        "index": 0,
                        "gridProperties": {"rowCount": 100, "columnCount": 10},
                    }
                }
            ],
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.get_spreadsheet_info("sheet_abc")

        self.assertIsNone(result.error)
        self.assertEqual(result.data["title"], "Inventory Tracker")
        self.assertEqual(result.data["total_sheets"], 1)
        self.assertEqual(result.data["sheets"][0]["title"], "Overview")

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_add_sheet_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.batchUpdate.return_value.execute.return_value = {
            "replies": [
                {
                    "addSheet": {
                        "properties": {
                            "sheetId": 12345,
                            "title": "NewTab",
                            "index": 1,
                            "gridProperties": {"rowCount": 500, "columnCount": 20},
                        }
                    }
                }
            ]
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.add_sheet("sheet_abc", title="NewTab", rows=500, columns=20)

        self.assertIsNone(result.error)
        self.assertEqual(result.data["sheet_id"], 12345)
        self.assertEqual(result.data["title"], "NewTab")
        self.assertEqual(result.data["row_count"], 500)

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_batch_get_ranges_success(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.batchGet.return_value.execute.return_value = {
            "valueRanges": [
                {"range": "Sheet1!A1:B2", "values": [["1", "2"]]},
                {"range": "Sheet2!C1:D2", "values": [["3", "4"]]},
            ]
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.batch_get_ranges("sheet_abc", ranges="Sheet1!A1:B2, Sheet2!C1:D2")

        self.assertIsNone(result.error)
        self.assertEqual(result.data["total_ranges"], 2)
        self.assertEqual(len(result.data["value_ranges"]), 2)

    @patch.object(GoogleSheetsPlugin, "_service")
    def test_http_error_handling(self, mock_service):
        resp = Response({"status": 404})
        resp.status = 404
        content = b'{"error": {"message": "Requested entity was not found."}}'
        http_err = HttpError(resp, content)

        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.get.return_value.execute.side_effect = http_err

        plugin = GoogleSheetsPlugin()
        result = plugin.read_range("invalid_id", "Sheet1!A1")

        self.assertIsNotNone(result.error)
        self.assertIn("Requested entity was not found", result.error)
        # Verify ToolResult serialization includes error
        json_res = result.to_json()
        self.assertIn("error", json_res)
    @patch.object(GoogleSheetsPlugin, "_service")
    def test_dispatch_tool_via_sdk(self, mock_service):
        mock_sheets = MagicMock()
        mock_service.return_value.spreadsheets.return_value = mock_sheets
        mock_sheets.values.return_value.get.return_value.execute.return_value = {
            "range": "Sheet1!A1:B2",
            "values": [["1", "2"]],
        }

        plugin = GoogleSheetsPlugin()
        result = plugin.dispatch_tool(
            "read_range",
            {"spreadsheet_id": "test_sheet_id", "range": "Sheet1!A1:B2"},
        )
        self.assertIsInstance(result, ToolResult)
        self.assertEqual(result.data["spreadsheet_id"], "test_sheet_id")


if __name__ == "__main__":
    unittest.main()

