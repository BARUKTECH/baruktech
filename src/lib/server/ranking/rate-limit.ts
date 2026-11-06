/**
 * Limitacao de requisicoes por endereco IP.
 *
 * A implementacao usa memoria do isolate do Worker: e uma barreira rapida e
 * best-effort contra abuso, nao uma garantia distribuida. A protecao que
 * realmente persiste e a tabela `ranking_runs` do D1 (que impede reenvio) e
 * a verificacao de plausibilidade da pontuacao.
 */

type Bucket = {
  count: number;
  resetAt: number;
};

export type RateLimitRule = {
  /** Numero maximo de requisicoes na janela. */
  limit: number;
  /** Tamanho da janela em milissegundos. */
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export class RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(private readonly maxBuckets = 5000) {}

  check(key: string, rule: RateLimitRule, now = Date.now()): RateLimitResult {
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
      this.prune(now);
      return {
        allowed: true,
        remaining: rule.limit - 1,
        retryAfterSeconds: 0,
      };
    }

    if (bucket.count >= rule.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      };
    }

    bucket.count += 1;
    return {
      allowed: true,
      remaining: rule.limit - bucket.count,
      retryAfterSeconds: 0,
    };
  }

  /** Remove janelas expiradas e limita o tamanho do mapa. */
  private prune(now: number) {
    if (this.buckets.size <= this.maxBuckets) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
    // Se ainda assim estiver grande, descarta as entradas mais antigas.
    if (this.buckets.size > this.maxBuckets) {
      const entries = [...this.buckets.entries()].sort(
        (a, b) => a[1].resetAt - b[1].resetAt,
      );
      for (let index = 0; index < entries.length - this.maxBuckets; index += 1) {
        this.buckets.delete(entries[index][0]);
      }
    }
  }

  clear() {
    this.buckets.clear();
  }
}

/**
 * Regras aplicadas pelo ranking.
 *
 * Os limites sao por endereco IP e por hora. Um jogador normal envia no
 * maximo um resultado por partida, entao 30 envios por hora folga com
 * folga. As protecoes que realmente importam sao a tabela `ranking_runs`
 * (impede reenvio) e a verificacao de plausibilidade da pontuacao.
 */
export const READ_RULE: RateLimitRule = { limit: 240, windowMs: 60_000 };
export const WRITE_RULE: RateLimitRule = { limit: 30, windowMs: 60 * 60_000 };
export const RUN_RULE: RateLimitRule = { limit: 240, windowMs: 60 * 60_000 };
