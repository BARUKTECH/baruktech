/**
 * Tipos minimos da infraestrutura do ranking.
 *
 * Sao definidos aqui (e nao importados dos tipos gerados da Cloudflare)
 * para que o codigo do servidor compile da mesma forma no desenvolvimento,
 * no build e nos testes em Node.
 */

/** Subconjunto da interface `D1Database` usado pelo ranking. */
export type D1PreparedStatementLike = {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1ResultLike<T>>;
  run<T = unknown>(): Promise<D1ResultLike<T>>;
};

export type D1ResultLike<T = unknown> = {
  results?: T[];
  success: boolean;
  meta?: {
    changes?: number;
    last_row_id?: number;
    duration?: number;
  };
};

export type D1DatabaseLike = {
  prepare(query: string): D1PreparedStatementLike;
  batch<T = unknown>(
    statements: D1PreparedStatementLike[],
  ): Promise<D1ResultLike<T>[]>;
};

/** Ambiente do Worker com os bindings usados pelo ranking. */
export type RankingEnv = {
  /** Binding do banco D1. */
  DB?: D1DatabaseLike;
  /**
   * Segredo usado para assinar os tokens de partida.
   * Em desenvolvimento cai para um valor local; em producao e obrigatorio.
   */
  RANKING_TOKEN_SECRET?: string;
  /** Binding dos assets estaticos (usado pelo Vinext). */
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
};

/**
 * Contexto de execucao do Worker.
 *
 * Tipos proprios para nao depender dos tipos gerados da plataforma: o
 * codigo do servidor precisa compilar igual no desenvolvimento, no build e
 * nos testes.
 */
export type WorkerExecutionContext = {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException?(): void;
};

/** Uma posicao do ranking global. */
export type LeaderboardRow = {
  rank: number;
  name: string;
  score: number;
  createdAt: string;
};

/** Resposta de `GET /api/ranking`. */
export type RankingSnapshot = {
  entries: LeaderboardRow[];
  updatedAt: string | null;
};

/** Resposta de `GET /api/ranking/check`. */
export type RankingQualification = {
  qualifies: boolean;
  position: number | null;
  threshold: number | null;
};

/** Limite de vozes do ranking. */
export const LEADERBOARD_SIZE = 7;
