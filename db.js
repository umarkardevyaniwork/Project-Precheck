// db.js — Local SQLite storage (Node's built-in node:sqlite module, no native deps).
// Data persists in ./data/projectprecheck.db so reports and profiles survive restarts.
const path = require("path");
const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, "projectprecheck.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT DEFAULT '',
    dob TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    project_name TEXT NOT NULL,
    domain TEXT NOT NULL,
    technologies TEXT NOT NULL,
    score INTEGER NOT NULL,
    readiness TEXT NOT NULL,
    dimensions TEXT NOT NULL,
    risks TEXT NOT NULL,
    recommendations TEXT NOT NULL,
    document_name TEXT,
    document_path TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

console.log("✅ SQLite database ready at data/projectprecheck.db");

module.exports = db;
