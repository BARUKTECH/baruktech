import {
  LEADERBOARD_SIZE,
  type D1DatabaseLike,
  type LeaderboardRow,
  type RankingEnv,
  type RankingSnapshot,
} from "./types";

/** Recupera o binding do D1, ou `null` quando ele nao esta configurado. */
export const getDatabase = (env: RankingEnv): D1DatabaseLike | null =>
  env.DB ?? null;

/**
 * Le o TOP 7 do ranking.
 *
 * A ordenacao e deterministica: pontuacao decrescente; em empate, o
 * resultado registrado primeiro fica na frente (`created_at` e, em ultimo
 * caso, `id`).
 */
export const listTop = async (
  database: D1DatabaseLike,
): Promise<RankingSnapshot> => {
  const statement = database
    .prepare(
      `SELECT name, score, created_at
         FROM leaderboard
        ORDER BY score DESC, created_at ASC, id ASC
        LIMIT ?`,
    )
    .bind(LEADERBOARD_SIZE);

  const result = await statement.all();
  const rows = result.results ?? [];

  const entries: LeaderboardRow[] = rows.map((row, index) => {
    const record = row as {
      name?: string;
      score?: number;
      created_at?: number;
    };
    return {
      rank: index + 1,
      name: String(record.name ?? ""),
      score: Number(record.score ?? 0),
      createdAt: new Date(Number(record.created_at ?? 0)).toISOString(),
    };
  });

  const updatedAt = entries.length
    ? entries[entries.length - 1].createdAt
    : null;

  return { entries, updatedAt };
};

/**
 * Guarda um resultado e mantem a tabela com no maximo sete linhas.
 *
 * As tres operacoes rodam no mesmo `batch` do D1, que e transacional: ou
 * todas valem, ou nenhuma. Isso garante que dois envios simultaneos nunca
 * deixem oito ou nove posicoes no ranking.
 *
 * A insercao so acontece se a partida ainda nao tiver sido usada
 * (`used_at IS NULL`), o que impede o reenvio do mesmo resultado.
 */
export const insertAndPrune = async (
  database: D1DatabaseLike,
  entry: {
    name: string;
    score: number;
    runId: string;
    createdAt: number;
    ipHash: string | null;
  },
): Promise<{ inserted: boolean }> => {
  const now = Date.now();

  const insert = database
    .prepare(
      `INSERT INTO leaderboard (name, score, run_id, created_at)
       SELECT ?, ?, ?, ?
        WHERE EXISTS (
          SELECT 1 FROM ranking_runs WHERE run_id = ? AND used_at IS NULL
        )`,
    )
    .bind(
      entry.name,
      entry.score,
      entry.runId,
      entry.createdAt,
      entry.runId,
    );

  const markUsed = database
    .prepare(
      `UPDATE ranking_runs
          SET used_at = ?, ip_hash = COALESCE(?, ip_hash)
        WHERE run_id = ? AND used_at IS NULL`,
    )
    .bind(now, entry.ipHash, entry.runId);

  const prune = database
    .prepare(
      `DELETE FROM leaderboard
        WHERE id NOT IN (
          SELECT id FROM leaderboard
           ORDER BY score DESC, created_at ASC, id ASC
           LIMIT ?
        )`,
    )
    .bind(LEADERBOARD_SIZE);

  const results = await database.batch([insert, markUsed, prune]);
  const changes = results[0]?.meta?.changes ?? 0;

  return { inserted: changes > 0 };
};

/** Registra o inicio de uma partida (ticket de token). */
export const registerRun = async (
  database: D1DatabaseLike,
  runId: string,
  issuedAt: number,
  ipHash: string | null,
) => {
  const statement = database
    .prepare(
      `INSERT INTO ranking_runs (run_id, issued_at, ip_hash)
       VALUES (?, ?, ?)
       ON CONFLICT (run_id) DO NOTHING`,
    )
    .bind(runId, issuedAt, ipHash);

  await statement.run();
};

/**
 * Verifica se uma pontuacao entraria no TOP 7.
 *
 * Como o resultado novo e sempre mais recente, ele fica atras dos resultados
 * de pontuacao igual — empate favorece quem chegou primeiro.
 */
export const checkEligibility = async (
  database: D1DatabaseLike,
  score: number,
): Promise<{ qualifies: boolean; position: number | null; threshold: number | null }> => {
  // Uma partida sem pontos nao entra no ranking.
  if (score < 1) {
    return { qualifies: false, position: null, threshold: null };
  }

  const statement = database
    .prepare(
      `SELECT score
         FROM leaderboard
        ORDER BY score DESC, created_at ASC, id ASC
        LIMIT ?`,
    )
    .bind(LEADERBOARD_SIZE);

  const result = await statement.all();
  const rows = (result.results ?? []) as { score?: number }[];
  const scores = rows.map((row) => Number(row.score ?? 0));

  const better = scores.filter((value) => value > score).length;
  const position = better + 1;
  const qualifies = position <= LEADERBOARD_SIZE;
  const threshold = scores.length >= LEADERBOARD_SIZE ? scores[scores.length - 1] : null;

  return {
    qualifies,
    position: qualifies ? position : null,
    threshold,
  };
};
