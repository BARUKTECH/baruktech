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
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });

const error = (status: number, message: string) =>
  json({ error: message }, status);

/** Hosts do ambiente local de desenvolvimento. */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/**
 * `true` quando a requisicao vem do ambiente local.
 *
 * Usado para permitir o segredo de desenvolvimento e o `X-Forwarded-For`:
 * fora do localhost esses dois caminhos nao podem ser usados, porque o
 * cliente poderia forja-los.
 */
const isLocalRequest = (url: URL) => LOCAL_HOSTS.has(url.hostname);

/**
 * Endereco do cliente para o limite de requisicoes.
 *
 * `CF-Connecting-IP` e definido pela plataforma e nao pode ser forjado pelo
 * cliente. O `X-Forwarded-For` so e considerado em requisicoes locais.
 */
const clientIp = (request: Request, isLocal: boolean) => {
  const cfIp = request.headers.get("CF-Connecting-IP")?.trim();
  if (cfIp) return cfIp;
  if (isLocal) {
    const forwarded = request.headers
      .get("X-Forwarded-For")
      ?.split(",")[0]
      ?.trim();
    if (forwarded) return forwarded;
    return "local";
  }
  return "desconhecido";
};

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
const handleRun = async (
  request: Request,
  env: RankingEnv,
  ip: string,
  secret: string,
) => {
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
const handleSubmit = async (
  request: Request,
  env: RankingEnv,
  ip: string,
  secret: string,
) => {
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
  const isLocal = isLocalRequest(url);
  const ip = clientIp(request, isLocal);
  const path = url.pathname.replace(/\/+$/, "") || "/api/ranking";

  try {
    // Sem um segredo valido o ranking fica indisponivel: e melhor do que
    // assinar tokens com um segredo publico e versionado.
    const secret = resolveSecret(env, isLocal);
    if (!secret) {
      return error(
        503,
        "Ranking global indisponivel: segredo de assinatura nao configurado.",
      );
    }

    if (path === "/api/ranking" && request.method === "GET") {
      return await handleList(request, env, ip);
    }
    if (path === "/api/ranking/check" && request.method === "GET") {
      return await handleCheck(request, env, ip);
    }
    if (path === "/api/ranking/run" && request.method === "POST") {
      return await handleRun(request, env, ip, secret);
    }
    if (path === "/api/ranking" && request.method === "POST") {
      return await handleSubmit(request, env, ip, secret);
    }

    return error(405, "Metodo nao permitido.");
  } catch {
    // Falha inesperada no servidor: nao derruba a partida do jogador.
    return error(500, "Nao foi possivel consultar o ranking agora.");
  }
};
