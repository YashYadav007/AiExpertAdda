CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL, display_name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','student')),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), language TEXT NOT NULL DEFAULT 'en' CHECK(language IN ('en','hi')));
CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE login_attempts (scope TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE progress (user_id INTEGER NOT NULL REFERENCES users(id), skill TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0, bookmarked INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '',
  visited_at TEXT, PRIMARY KEY(user_id,skill));
CREATE TABLE visits (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), skill TEXT NOT NULL,
  visited_at TEXT NOT NULL);
CREATE INDEX visits_user ON visits(user_id,id);
