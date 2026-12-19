INSERT INTO catalog_plugins (
    author, category, current_version, description, display_name, is_signed, plugin_type, publish_status, signature_status, slug
) VALUES (
    'tidepool', 'data', '0.2.0', 'Read, write, append, and manage data in Google Spreadsheets using a Google Service Account', 'Google Sheets', true, 'tool', 'published', 'verified', 'yawm:google-sheets'
)
ON CONFLICT (slug) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    category = EXCLUDED.category,
    current_version = EXCLUDED.current_version,
    description = EXCLUDED.description,
    updated_at = NOW();

INSERT INTO catalog_plugin_versions (
    manifest_hash, manifest_json, min_backend_version, min_daemon_version, plugin_slug, release_notes, version, version_status
) VALUES (
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', '{"author":"tidepool","category":"data","credentials":[{"label":"Service Account JSON","name":"service_account_json","required":true,"type":"secret"}],"description":"Read, write, append, and manage data in Google Spreadsheets using a Google Service Account","display_name":"Google Sheets","name":"google-sheets","tags":["google","sheets","spreadsheet","integration","tool"],"tools":[{"description":"Read cell values from a spreadsheet range (e.g. Sheet1!A1:C10)","label":"Read Range","name":"read_range"},{"description":"Write a 2-D array of values into a spreadsheet range","label":"Write Range","name":"write_range"},{"description":"Append rows after the last row with data in a sheet","label":"Append Rows","name":"append_rows"},{"description":"Clear all values in a spreadsheet range","label":"Clear Range","name":"clear_range"},{"description":"Create a new Google Spreadsheet with an optional list of initial sheet names","label":"Create Spreadsheet","name":"create_spreadsheet"},{"description":"Fetch metadata and worksheet tabs information for a Google Spreadsheet","label":"Get Spreadsheet Info","name":"get_spreadsheet_info"},{"description":"Add a new worksheet tab to an existing spreadsheet","label":"Add Sheet","name":"add_sheet"},{"description":"Read multiple cell ranges from a spreadsheet in a single call","label":"Batch Get Ranges","name":"batch_get_ranges"}],"type":"tool","version":"0.2.0"}'::jsonb, '0.1.0', '0.1.0', 'yawm:google-sheets', '8 tools for reading, writing, appending, creating spreadsheets, tabs, and batch reading ranges', '0.2.0', 'published'
)
ON CONFLICT (plugin_slug, version) DO UPDATE SET
    manifest_json = EXCLUDED.manifest_json,
    release_notes = EXCLUDED.release_notes,
    updated_at = NOW();