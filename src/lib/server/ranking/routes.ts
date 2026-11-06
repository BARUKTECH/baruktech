import {
  checkEligibility,
  getDatabase,
  insertAndPrune,
  listTop,
  registerRun,
} from "./db";
import {
  RateLimiter,
  READ_RULE,
  RUN_RULE,
  WRITE_RULE,
} from "./rate-limit";
import {
  hashIp,
  issueRunToken,
  resolveSecret,
  verifyRunToken,
} from "./tokens";
import {
  validateName,
  validateRunId,
  validateScore,
} from "./validate";
import type { RankingEnv } from "./types";

/** Limiter compartilhado entre as requisicoes do isolate. */
const limiter = new RateLimiter();

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });

const error = (status: number, message: string) =>
  json({ error: message }, status);

const clientIp = (request: Request) =>
  request.headers.get("CF-Connecting-IP") ??
  request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ??
  "desconhecido";

const readJson = async (request: Request): Promise<Record<string, unknown> | null> => {
  try {
    const body = await request.text();
    if (!body || body.length > 4096) return null;
    const parsed = JSON.parse(body);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

/**
 * Resposta do endpoint `POST /api/ranking/run`: emite o ticket da partida.
 */
const handleRun = async (request: Request, env: RankingEnv, ip: string) => {
  const rate = limiter.check(`run:${ip}`, RUN_RULE);
  if (!rate.allowed) {
    return error(429, "Muitas partidas iniciadas. Aguarde alguns minutos.");
  }

  const database = getDatabase(env);
  if (!database) {
    return error(503, "Ranking global indisponivel.");
  }

  const runId = crypto.randomUUID();
  const issuedAt = Date.now();
  const secret = resolveSecret(env);
  const ipHash = await hashIp(ip, secret);

  await registerRun(database, runId, issuedAt, ipHash);
  const token = await issueRunToken(secret, runId, issuedAt);

  return json({ runId, token, issuedAt });
};

/**
 * Resposta do endpoint `GET /api/ranking`.
 */
const handleList = async (request: Request, env: RankingEnv, ip: string) => {
  const rate = limiter.check(`read:${ip}`, READ_RULE);
  if (!rate.allowed) {
    return error(429, "Muitas consultas. Aguarde um instante.");
  }

  const database = getDatabase(env);
  if (!database) {
    return error(503, "Ranking global indisponivel.");
  }

  const snapshot = await listTop(database);
  return json(snapshot);
};

/**
 * Resposta do endpoint `GET /api/ranking/check?score=N`.
 */
const handleCheck = async (request: Request, env: RankingEnv, ip: string) => {
  const rate = limiter.check(`read:${ip}`, READ_RULE);
  if (!rate.allowed) {
    return error(429, "Muitas consultas. Aguarde um instante.");
  }

  const database = getDatabase(env);
  if (!database) {
    return error(503, "Ranking global indisponivel.");
  }

  const url = new URL(request.url);
  const score = Number(url.searchParams.get("score"));

  if (!Number.isFinite(score) || score < 0) {
    return error(400, "Pontuacao invalida.");
  }

  const qualification = await checkEligibility(database, Math.trunc(score));
  return json(qualification);
};

/**
 * Resposta do endpoint `POST /api/ranking`.
 */
const handleSubmit = async (request: Request, env: RankingEnv, ip: string) => {
  const rate = limiter.check(`write:${ip}`, WRITE_RULE);
  if (!rate.allowed) {
    return error(429, "Muitos envios seguidos. Aguarde alguns minutos.");
  }

  const database = getDatabase(env);
  if (!database) {
    return error(503, "Ranking global indisponivel.");
  }

  const body = await readJson(request);
  if (!body) {
    return error(400, "Corpo da requisicao invalido.");
  }

  const name = validateName(body.name);
  if (!name.valid) {
    return error(400, name.reason);
  }

  const runId = validateRunId(body.runId);
  if (!runId) {
    return error(400, "Identificador de partida invalido.");
  }

  const secret = resolveSecret(env);
  const token = await verifyRunToken(secret, body.token, runId);
  if (!token.valid) {
    return error(403, token.reason);
  }

  const durationMs = Date.now() - token.issuedAt;
  const score = validateScore(body.score, durationMs);
  if (!score.valid) {
    return error(422, score.reason);
  }

  const ipHash = await hashIp(ip, secret);
  const result = await insertAndPrune(database, {
    name: name.value,
    score: score.value,
    runId,
    createdAt: Date.now(),
    ipHash,
  });

  if (!result.inserted) {
    return error(409, "Este resultado ja foi enviado.");
  }

  const snapshot = await listTop(database);
  return json(snapshot, 201);
};

/**
 * Roteia as requisicoes do ranking global.
 */
export const handleRankingRequest = async (
  request: Request,
  url: URL,
  env: RankingEnv,
): Promise<Response> => {
  const ip = clientIp(request);
  const path = url.pathname.replace(/\/+$/, "") || "/api/ranking";

  try {
    if (path === "/api/ranking" && request.method === "GET") {
      return await handleList(request, env, ip);
    }
    if (path === "/api/ranking/check" && request.method === "GET") {
      return await handleCheck(request, env, ip);
    }
    if (path === "/api/ranking/run" && request.method === "POST") {
      return await handleRun(request, env, ip);
    }
    if (path === "/api/ranking" && request.method === "POST") {
      return await handleSubmit(request, env, ip);
    }

    return error(405, "Metodo nao permitido.");
  } catch {
    // Falha inesperada no servidor: nao derruba a partida do jogador.
    return error(500, "Nao foi possivel consultar o ranking agora.");
  }
};
