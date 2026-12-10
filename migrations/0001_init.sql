-- Feito por Michel Brotherhood
CREATE TABLE IF NOT EXISTS proposals (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  data           TEXT NOT NULL,            -- versão de trabalho (rascunho/edição)
  published_data TEXT,                     -- snapshot visível no link; NULL = link desativado
  published_at   TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_proposals_updated ON proposals (updated_at DESC);

CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id TEXT NOT NULL,
  kind        TEXT NOT NULL,               -- 'view' | 'accept'
  ts          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_proposal ON events (proposal_id, kind);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_ip ON login_attempts (ip, ts);
