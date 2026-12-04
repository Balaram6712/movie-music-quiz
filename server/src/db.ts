import { DatabaseSync } from 'node:sqlite';
import { DB_PATH } from './paths';

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    year INTEGER NOT NULL,
    language TEXT,
    UNIQUE (title, year)
  );

  CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY,
    movie_id INTEGER NOT NULL REFERENCES movies(id),
    song_title TEXT NOT NULL,
    clip_path TEXT NOT NULL,
    clip_duration_sec REAL NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (movie_id, song_title)
  );

  CREATE TABLE IF NOT EXISTS rounds (
    id TEXT PRIMARY KEY,
    song_id TEXT NOT NULL REFERENCES songs(id),
    attempts_used INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'playing' CHECK (status IN ('playing', 'won', 'lost')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);
