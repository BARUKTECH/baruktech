/**
 * Cliente HTTP do ranking global TOP 7.
 *
 * Todas as funções devolvem um resultado discriminado em vez de lançar
 * exceção: a indisponibilidade do ranking nunca pode derrubar o jogo.
 */

export type RankingEntry = {
  rank: number;
  name: string;
  score: number;
  /** Data/hora do resultado em ISO 8601. */
  createdAt: string;
};

export type RankingSnapshot = {
  entries: RankingEntry[];
  /** Data/hora da última atualização do ranking em ISO 8601. */
  updatedAt: string | null;
};

export type RankingQualification = {
  /** `true` quando a pontuação entra no TOP 7. */
  qualifies: boolean;
  /** Posição prevista no ranking (1 a 7) quando qualifies é `true`. */
  position: number | null;
  /** Menor pontuação que ainda，保证 a entrada no TOP 7. */
  threshold: number | null;
};

export type RankingRunTicket = {
  /** Identificador único da partida. */
  runId: string;
  /** Token assinado pelo servidor, usado na validação do envio. */
  token: string;
  /** Momento de emissão do token (epoch em milissegundos). */
  issuedAt: number;
};

export type RankingFailureReason =
  /** O servidor não respondeu (rede, API fora do ar, rota inexistente). */
  | "offline"
  /** O servidor respondeu, mas recusou a requisição. */
  | "rejected"
  /** O servidor respondeu com um payload inesperado. */
  | "invalid";

export type RankingResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: RankingFailureReason; message: string };

const RANKING_BASE = "/api/ranking";
const REQUEST_TIMEOUT_MS = 8000;

const OFFLINE_MESSAGE =
  "Ranking global indisponível no momento. O jogo continua funcionando normalmente.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseEntry = (value: unknown, fallbackRank: number): RankingEntry | null => {
  if (!isRecord(value)) return null;

  const name = typeof value.name === "string" ? value.name : "";
  const score = Number(value.score);
  if (!name || !Number.isFinite(score)) return null;

  const rank = Number(value.rank);
  const createdAt = typeof value.createdAt === "string" ? value.createdAt : "";

  return {
    rank: Number.isFinite(rank) && rank > 0 ? rank : fallbackRank,
    name,
    score: Math.trunc(score),
    createdAt,
  };
};

const parseEntries = (value: unknown): RankingEntry[] => {
  if (!Array.isArray(value)) return [];
  const entries: RankingEntry[] = [];
  value.forEach((raw, index) => {
    const entry = parseEntry(raw, index + 1);
    if (entry) entries.push(entry);
  });
  return entries;
};

const parseTimestamp = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

async function request<T>(
  path: string,
  init: RequestInit,
  parse: (payload: unknown) => T,
): Promise<RankingResult<T>> {
  if (typeof window === "undefined") {
    return { ok: false, reason: "offline", message: OFFLINE_MESSAGE };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(path, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const message =
        isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `O servidor respondeu com status ${response.status}.`;
      return { ok: false, reason: "rejected", message };
    }

    return { ok: true, data: parse(payload) };
  } catch {
    return { ok: false, reason: "offline", message: OFFLINE_MESSAGE };
  } finally {
    window.clearTimeout(timeout);
  }
}

const parseSnapshot = (payload: unknown): RankingSnapshot => {
  const entries = isRecord(payload) ? parseEntries(payload.entries) : [];
  const updatedAt = isRecord(payload) ? parseTimestamp(payload.updatedAt) : null;
  return { entries, updatedAt };
};

const parseQualification = (payload: unknown): RankingQualification => {
  if (!isRecord(payload)) {
    return { qualifies: false, position: null, threshold: null };
  }
  const position = Number(payload.position);
  const threshold = Number(payload.threshold);
  return {
    qualifies: payload.qualifies === true,
    position: Number.isFinite(position) && position > 0 ? position : null,
    threshold: Number.isFinite(threshold) ? threshold : null,
  };
};

const parseTicket = (payload: unknown): RankingRunTicket | null => {
  if (!isRecord(payload)) return null;
  const runId = typeof payload.runId === "string" ? payload.runId : "";
  const token = typeof payload.token === "string" ? payload.token : "";
  const issuedAt = Number(payload.issuedAt);
  if (!runId || !token || !Number.isFinite(issuedAt)) return null;
  return { runId, token, issuedAt };
};

/** Lê o ranking global (TOP 7). */
export function fetchRanking(): Promise<RankingResult<RankingSnapshot>> {
  return request(RANKING_BASE, { method: "GET" }, parseSnapshot);
}

/** Verifica se uma pontuação é elegível para o TOP 7. */
export function checkEligibility(
  score: number,
): Promise<RankingResult<RankingQualification>> {
  const query = `?score=${encodeURIComponent(String(Math.trunc(score)))}`;
  return request(`${RANKING_BASE}/check${query}`, { method: "GET" }, parseQualification);
}

/**
 * Solicita um ticket de partida. O servidor assina o token e passa a
 * acompanhar o tempo de voo para validar a plausibilidade da pontuação.
 */
export function requestRunTicket(): Promise<RankingResult<RankingRunTicket>> {
  return request<RankingRunTicket | null>(
    `${RANKING_BASE}/run`,
    { method: "POST" },
    parseTicket,
  ).then((result) =>
    result.ok
      ? result.data
        ? { ok: true as const, data: result.data }
        : { ok: false as const, reason: "invalid" as const, message: "Ticket inválido." }
      : result,
  );
}

/** Envia um resultado para o ranking global. */
export function submitScore(input: {
  name: string;
  score: number;
  runId: string;
  token: string;
}): Promise<RankingResult<RankingSnapshot>> {
  return request(
    RANKING_BASE,
    {
      method: "POST",
      body: JSON.stringify({
        name: input.name,
        score: Math.trunc(input.score),
        runId: input.runId,
        token: input.token,
      }),
    },
    parseSnapshot,
  );
}

export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 18;

/**
 * Normaliza o nome do jogador no cliente para dar retorno imediato.
 * O servidor repete a mesma validação — esta é apenas uma camada de UX.
 */
export function normalizePlayerName(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH);
}

export type NameValidation =
  | { valid: true; value: string }
  | { valid: false; reason: string };

export function validatePlayerName(raw: string): NameValidation {
  const value = normalizePlayerName(raw);

  if (value.length < NAME_MIN_LENGTH) {
    return {
      valid: false,
      reason: `Use pelo menos ${NAME_MIN_LENGTH} caracteres.`,
    };
  }
  if (!/^[\p{L}\p{N} _.\-]+$/u.test(value)) {
    return {
      valid: false,
      reason: "Use apenas letras, números, espaço, ponto, hífen ou sublinhado.",
    };
  }
  if (/^\d+$/.test(value)) {
    return { valid: false, reason: "O nome não pode ser apenas números." };
  }

  return { valid: true, value };
}

/** Formata a data do resultado para exibição curta e legível. */
export function formatRankingDate(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}
