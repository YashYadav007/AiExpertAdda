CREATE TABLE questions (id INTEGER PRIMARY KEY, skill TEXT NOT NULL, format TEXT NOT NULL CHECK(format IN
 ('single_select','multiple_select','match','drag_drop','subjective','fill_blank','scenario')),
 prompt TEXT NOT NULL, payload_json TEXT NOT NULL, rubric_json TEXT NOT NULL);
CREATE INDEX questions_skill ON questions(skill);
CREATE TABLE attempts (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
 level TEXT NOT NULL CHECK(level IN ('domain','subdomain','skill')), scope TEXT NOT NULL,
 started_at TEXT NOT NULL, submitted_at TEXT);
CREATE TABLE responses (attempt_id INTEGER NOT NULL REFERENCES attempts(id),
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 10), question_id INTEGER NOT NULL REFERENCES questions(id),
 answer_json TEXT, score REAL CHECK(score BETWEEN 0 AND 1),
 PRIMARY KEY(attempt_id,position), UNIQUE(attempt_id,question_id));
CREATE TABLE mastery (user_id INTEGER NOT NULL REFERENCES users(id), skill TEXT NOT NULL,
 score REAL NOT NULL CHECK(score BETWEEN 0 AND 1), evidence_count INTEGER NOT NULL CHECK(evidence_count>=0),
 PRIMARY KEY(user_id,skill));
