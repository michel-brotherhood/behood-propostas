-- Feito por Michel Brotherhood
-- Contratos a partir de PDF importado: o original fica em tabela própria (limite de 2 MB por linha no D1),
-- junto com a posição dos campos. Apagado na entrega, como o resto do contrato.
ALTER TABLE contracts ADD COLUMN kind TEXT NOT NULL DEFAULT 'text';
ALTER TABLE contracts ADD COLUMN layout TEXT NOT NULL DEFAULT '[]';
CREATE TABLE IF NOT EXISTS contract_docs (
  contract_id TEXT PRIMARY KEY,
  pdf TEXT NOT NULL,
  sha TEXT NOT NULL,
  pages INTEGER NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
