# Google Sheets Plugin for Tidepool

Google Sheets integration plugin for Tidepool / YAWM. Enables Tidepool agents and workflows to read, write, append, and manage spreadsheets in Google Sheets using a Google Cloud Service Account.

---

## 🛠️ Supported Tools & Features

The plugin provides 8 comprehensive tools:

| Tool                   | Description                                                    | Key Parameters                                            |
| :--------------------- | :------------------------------------------------------------- | :-------------------------------------------------------- |
| `read_range`           | Read cell values from a specified range (e.g. `Sheet1!A1:D10`) | `spreadsheet_id`, `range`                                 |
| `write_range`          | Overwrite cell values in a range with a 2-D array or CSV       | `spreadsheet_id`, `range`, `values`, `value_input_option` |
| `append_rows`          | Append new rows after the last row with data                   | `spreadsheet_id`, `range`, `values`, `value_input_option` |
| `clear_range`          | Clear cell values in a range (cell formatting is preserved)    | `spreadsheet_id`, `range`                                 |
| `create_spreadsheet`   | Create a new Google Spreadsheet                                | `title`, `sheet_names` (optional)                         |
| `get_spreadsheet_info` | Fetch spreadsheet metadata, locale, timezone, and sheet tabs   | `spreadsheet_id`                                          |
| `add_sheet`            | Add a new worksheet tab to an existing spreadsheet             | `spreadsheet_id`, `title`, `rows`, `columns`              |
| `batch_get_ranges`     | Read multiple ranges in a single API call                      | `spreadsheet_id`, `ranges`                                |

---

## 🚀 Setup & Configuration Guide

### 1. Create a Google Cloud Service Account

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select an existing project or create a new one.
3. Navigate to **APIs & Services → Library**, search for and enable:
   - **Google Sheets API**
   - _(Optional for automated file sharing)_: **Google Drive API**
4. Go to **IAM & Admin → Service Accounts**, then click **Create Service Account**.
5. Give the service account a descriptive name (e.g., `tidepool-sheets-integration`), then click **Create and Continue**.
6. Click on the created service account, navigate to the **Keys** tab, then select **Add Key → Create New Key → JSON**. The JSON key file will be downloaded to your machine.

### 2. Share Your Spreadsheet with the Service Account

Open any spreadsheet you want Tidepool to access and click the **Share** button in the top right:

- Enter the service account email (e.g. `tidepool-sheets-integration@your-project.iam.gserviceaccount.com`).
- Assign appropriate access permissions:
  - **Viewer**: Sufficient for read-only tools (`read_range`, `batch_get_ranges`, `get_spreadsheet_info`).
  - **Editor**: Required for write tools (`write_range`, `append_rows`, `clear_range`, `add_sheet`).

> **Note:** The spreadsheet ID is found in the browser URL:
> `https://docs.google.com/spreadsheets/d/`**`<SPREADSHEET_ID>`**`/edit`

### 3. Configure Credentials in Tidepool

1. Open Tidepool in your browser.
2. Navigate to **Settings → Plugins → Google Sheets** (or open the Google Sheets plugin drawer).
3. Paste the entire content of the downloaded service account JSON key file into the **Service Account JSON** field, then save.

---

## 📝 Format for the `values` Parameter

The `values` parameter for `write_range` and `append_rows` accepts multiple flexible formats:

1. **JSON Array of Arrays:**

   ```json
   [
     ["Name", "Score", "Status"],
     ["Alice", 95, "Passed"],
     ["Bob", 88, "Passed"]
   ]
   ```

2. **JSON Array of Objects:**

   ```json
   [
     { "Name": "Alice", "Score": 95 },
     { "Name": "Bob", "Score": 88 }
   ]
   ```

   _(Column headers are automatically generated from the object keys in the first row)._

3. **CSV or Delimited Text Block:**
   ```csv
   Name,Score,Status
   Alice,95,Passed
   Bob,88,Passed
   ```

---

## 💻 Local Development & Testing

To run and test the plugin locally:

```bash
# Navigate to the plugin directory
cd examples/tidepool-google-sheets

# Install dependencies
pip install -r requirements.txt

# Run automated unit tests
python -m unittest test_plugin.py

# Or set credentials and run the plugin directly
export CREDENTIAL_SERVICE_ACCOUNT_JSON='{"type": "service_account", ...}'
python main.py
```

The plugin starts the standard JSON-RPC 2.0 (stdin/stdout) loop used by the Tidepool Plugin Daemon.
