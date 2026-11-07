import { MAX_RUN_DURATION_MS } from "./validate";
import type { D1DatabaseLike } from "./types";

/**
 * Retencao dos registros de partida (`ranking_runs`).
 *
 * A tabela guarda o historico de partidas iniciadas, usada para impedir
 * reenvio do mesmo resultado e para o controle de abuso. Ela cresce sem
 * limite, entao e limpa periodicamente por um Cron Trigger.
 */
export const RUN_RETENTION_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Data de corte: registros emitidos antes disso sao removidos.
 *
 * O corte e sempre **mais antigo** que a vida maxima de um token
 * (`MAX_RUN_DURATION_MS`). Assim, um token ainda valido nunca e removido:
 * toda linha apagada pertence a uma partida cujo token ja expirou.
 */
export const cleanupCutoff = (now: number) => {
  const byRetention = now - RUN_RETENTION_DAYS * DAY_MS;
  const byTokenLifetime = now - MAX_RUN_DURATION_MS;
  return Math.min(byRetention, byTokenLifetime);
};

export type CleanupResult = {
  /** Quantos registros de partida foram removidos. */
  removed: number;
  /** Data de corte usada na limpeza. */
  cutoff: number;
};

/**
 * Remove os registros de partida expirados.
 *
 * A tabela `leaderboard` (os sete melhores resultados) **nunca** e tocada:
 * o ranking continua intacto depois da limpeza.
 */
export const cleanupExpiredRuns = async (
  database: D1DatabaseLike,
  now: number = Date.now(),
): Promise<CleanupResult> => {
  const cutoff = cleanupCutoff(now);

  const statement = database
    .prepare(
      `DELETE FROM ranking_runs
        WHERE issued_at < ?
          AND issued_at < ?`,
    )
    .bind(cutoff, now - MAX_RUN_DURATION_MS);

  const result = await statement.run();

  return {
    removed: result.meta?.changes ?? 0,
    cutoff,
  };
};
