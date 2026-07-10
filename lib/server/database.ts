import { env } from "cloudflare:workers";

type AppEnv = { DB?: D1Database; OPENAI_API_KEY?: string };

export function database() {
  const db = (env as unknown as AppEnv).DB;
  if (!db) throw new Error("Database binding is unavailable");
  return db;
}

let initialized = false;
export async function ensureDatabase() {
  if (initialized) return database();
  const db = database();
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS generated_roadmaps (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, goal TEXT NOT NULL, title TEXT NOT NULL,
      graph_json TEXT NOT NULL, model TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)",
    ),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS roadmaps_user_idx ON generated_roadmaps(user_id, created_at DESC)",
    ),
    db.prepare(`CREATE TABLE IF NOT EXISTS workspace_items (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
      data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS workspace_items_user_kind_idx ON workspace_items(user_id, kind, updated_at DESC)",
    ),
    db.prepare(`CREATE TABLE IF NOT EXISTS roadmap_versions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, roadmap_id TEXT NOT NULL, label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS roadmap_versions_user_idx ON roadmap_versions(user_id, roadmap_id, created_at DESC)",
    ),
  ]);
  initialized = true;
  return db;
}

export function openAIKey() {
  const workerKey = (env as unknown as AppEnv).OPENAI_API_KEY;
  const processKey =
    typeof process !== "undefined" ? process.env.OPENAI_API_KEY : undefined;
  return workerKey || processKey;
}
