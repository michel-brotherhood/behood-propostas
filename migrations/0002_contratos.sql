-- Feito por Michel Brotherhood
-- Contratos: existem só enquanto em andamento; depois da entrega confirmada o conteúdo é apagado.
CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  number TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  fields TEXT NOT NULL DEFAULT '[]',
  values_json TEXT NOT NULL DEFAULT '{}',
  client_name TEXT NOT NULL DEFAULT '',
  client_email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 1,
  comments TEXT NOT NULL DEFAULT '[]',
  events TEXT NOT NULL DEFAULT '[]',
  signer TEXT,
  pdf TEXT,
  hash TEXT,
  sent_client INTEGER NOT NULL DEFAULT 0,
  sent_owner INTEGER NOT NULL DEFAULT 0,
  signed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts (status);
