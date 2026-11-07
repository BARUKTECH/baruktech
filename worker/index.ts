import handler from "vinext/server/fetch-handler";
import { handleRankingRequest } from "../src/lib/server/ranking/routes";
import { cleanupExpiredRuns } from "../src/lib/server/ranking/cleanup";
import { getDatabase } from "../src/lib/server/ranking/db";
import type {
  RankingEnv,
  WorkerExecutionContext,
} from "../src/lib/server/ranking/types";

/**
 * Entrada do Worker da BARUKTECH.
 *
 * O Vinext nao repassa o ambiente da Cloudflare para os handlers de API do
 * App Router (a chamada e `handlerFn(request, { params })`), entao as rotas
 * do ranking global sao tratadas aqui, onde o `env` esta disponivel.
 *
 * Tudo que nao for `/api/ranking*` e delegado ao Vinext, que continua
 * responsavel pelo site.
 */
const worker = {
  async fetch(
    request: Request,
    env: RankingEnv,
    ctx: WorkerExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/ranking")) {
      return handleRankingRequest(request, url, env);
    }

    return handler.fetch(request, env as never, ctx as never);
  },

  /**
   * Limpeza diaria dos registros de partida antigos (retencao de 30 dias).
   *
   * A tabela `leaderboard` (os sete melhores) nunca e tocada.
   */
  async scheduled(
    _event: { cron?: string; scheduledTime?: number },
    env: RankingEnv,
  ): Promise<void> {
    const database = getDatabase(env);
    if (!database) {
      console.warn("[ranking] Limpeza ignorada: banco D1 nao configurado.");
      return;
    }

    const result = await cleanupExpiredRuns(database);
    console.log(
      `[ranking] Limpeza concluida: ${result.removed} registro(s) removido(s) (corte em ${new Date(
        result.cutoff,
      ).toISOString()}).`,
    );
  },
};

export default worker;
