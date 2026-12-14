use tauri_plugin_sql::{Migration, MigrationKind};

pub fn migrations() -> Vec<Migration> {
    vec![Migration {
        version: 1,
        description: "create_boards_and_task_items",
        sql: r#"
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS boards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL DEFAULT '默认工作台',
                theme_color TEXT NOT NULL DEFAULT '#1E293B',
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS task_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                board_id INTEGER NOT NULL DEFAULT 1,
                parent_id INTEGER DEFAULT NULL,
                title TEXT NOT NULL,
                cycle_type INTEGER NOT NULL DEFAULT 1,
                priority INTEGER NOT NULL DEFAULT 0,
                is_completed INTEGER NOT NULL DEFAULT 0,
                promoted_to_today INTEGER NOT NULL DEFAULT 0,
                due_date INTEGER DEFAULT NULL,
                target_date TEXT DEFAULT NULL,
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                completed_at INTEGER DEFAULT NULL,
                FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_id) REFERENCES task_items(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_task_cycle ON task_items(board_id, cycle_type, is_completed);
            CREATE INDEX IF NOT EXISTS idx_task_parent ON task_items(parent_id);

            INSERT INTO boards (id, name, theme_color, sort_order, created_at)
            SELECT 1, '默认工作台', '#0F172A', 0, CAST(strftime('%s','now') AS INTEGER) * 1000
            WHERE NOT EXISTS (SELECT 1 FROM boards WHERE id = 1);
        "#,
        kind: MigrationKind::Up,
    }]
}
