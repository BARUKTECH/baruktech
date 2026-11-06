-- Ranking global TOP 7 do ROBO BIRD #BARUKTECH
-- Cloudflare D1 (SQLite)
--
-- Este arquivo e a migracao 0001. Ele cria o schema do zero e e seguro
-- para rodar em um banco novo. Nao altera nem apaga dados existentes.

-- ---------------------------------------------------------------- tabela
-- Contem apenas o TOP 7. Linhas fora do TOP 7 sao removidas no mesmo
-- `batch` que faz a insercao.
CREATE TABLE IF NOT EXISTS leaderboard (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  score       INTEGER NOT NULL,
  run_id      TEXT    NOT NULL UNIQUE,
  created_at  INTEGER NOT NULL
);

-- A ordenacao do ranking e deterministica:
-- pontuacao decrescente; em empate, o resultado registrado primeiro fica
-- na frente (`created_at` e, em ultimo caso, `id`).
CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
  ON leaderboard (score DESC, created_at ASC, id ASC);

-- ---------------------------------------------------------------- partidas
-- Registro das partidas iniciadas. `used_at` preenchido significa que o
-- resultado ja foi enviado (e nao pode ser reenviado).
--
-- Guardamos apenas um hash do endereco IP (com sal), nunca o IP em claro.
-- Finalidade: limite de abuso. Retencao sugerida: 30 dias (ver
-- `docs/ranking.md`).
CREATE TABLE IF NOT EXISTS ranking_runs (
  run_id     TEXT    PRIMARY KEY,
  issued_at  INTEGER NOT NULL,
  used_at    INTEGER,
  ip_hash    TEXT
);

CREATE INDEX IF NOT EXISTS idx_ranking_runs_issued
  ON ranking_runs (issued_at);
