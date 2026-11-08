CREATE TABLE IF NOT EXISTS documents (
  key TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS documents_updated_at ON documents (updated_at);

CREATE TABLE IF NOT EXISTS student_schedule_sheets (
  spreadsheet_id TEXT NOT NULL,
  sheet_name TEXT NOT NULL,
  row_count INTEGER NOT NULL,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (spreadsheet_id, sheet_name)
);

CREATE TABLE IF NOT EXISTS student_schedule_rows (
  spreadsheet_id TEXT NOT NULL,
  sheet_name TEXT NOT NULL,
  row_index INTEGER NOT NULL,
  section TEXT,
  time_label TEXT,
  content TEXT,
  extra TEXT,
  is_heading INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (spreadsheet_id, sheet_name, row_index)
);

CREATE INDEX IF NOT EXISTS student_schedule_rows_sheet_index
  ON student_schedule_rows (spreadsheet_id, sheet_name, row_index);
