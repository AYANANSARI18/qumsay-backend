// Opens the SQLite database and creates the tables if they do not exist yet.
const Database = require('better-sqlite3');

function openDb(file) {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day        INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6), -- 0 = Monday
      start      TEXT NOT NULL,                                -- "HH:MM"
      end        TEXT NOT NULL,                                -- "HH:MM"
      title      TEXT NOT NULL,
      cat        TEXT NOT NULL DEFAULT '',
      done_on    TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id, day, start);
  `);
  return db;
}

module.exports = { openDb };
