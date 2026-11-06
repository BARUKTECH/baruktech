/**
 * Tokens de partida assinados com HMAC.
 *
 * O servidor emite um token no inicio da partida e so aceita envios que
 * apresentem esse token. O token carrega o instante de emissao, o que
 * permite ao servidor verificar a duracao real da partida e, portanto, a
 * plausibilidade da pontuacao.
 */

const encoder = new TextEncoder();

/** Segredo usado em desenvolvimento quando nao ha nenhum configurado. */
export const DEVELOPMENT_SECRET =
  "baruktech-desenvolvimento-ranking-secret-nao-use-em-producao";

const toBase64Url = (bytes: Uint8Array) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const fromBase64Url = (value: string) => {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};

const hmac = async (secret: string, message: string) => {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message),
  );
  return toBase64Url(new Uint8Array(signature));
};

/** Comparacao em tempo constante para evitar vazamento por tempo. */
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
};

export const resolveSecret = (env: { RANKING_TOKEN_SECRET?: string }) => {
  const secret = env.RANKING_TOKEN_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : DEVELOPMENT_SECRET;
};

/** Emite um token de partida para o `runId` informado. */
export const issueRunToken = async (
  secret: string,
  runId: string,
  issuedAt: number,
): Promise<string> => {
  const payload = toBase64Url(
    encoder.encode(`${runId}.${issuedAt}`),
  );
  const signature = await hmac(secret, payload);
  return `${payload}.${signature}`;
};

export type TokenVerification =
  | { valid: true; runId: string; issuedAt: number }
  | { valid: false; reason: string };

/** Confere a assinatura do token e devolve os dados nele contidos. */
export const verifyRunToken = async (
  secret: string,
  token: unknown,
  expectedRunId: string,
): Promise<TokenVerification> => {
  if (typeof token !== "string" || token.length < 20) {
    return { valid: false, reason: "Token de partida invalido." };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Token de partida invalido." };
  }

  const [payload, signature] = parts;
  const expected = await hmac(secret, payload);
  if (!safeEqual(expected, signature)) {
    return { valid: false, reason: "Token de partida invalido." };
  }

  let decoded: string;
  try {
    decoded = new TextDecoder().decode(fromBase64Url(payload));
  } catch {
    return { valid: false, reason: "Token de partida invalido." };
  }

  const separator = decoded.lastIndexOf(".");
  if (separator < 0) {
    return { valid: false, reason: "Token de partida invalido." };
  }

  const runId = decoded.slice(0, separator);
  const issuedAt = Number(decoded.slice(separator + 1));

  if (!Number.isFinite(issuedAt) || issuedAt <= 0) {
    return { valid: false, reason: "Token de partida invalido." };
  }
  if (runId !== expectedRunId) {
    return { valid: false, reason: "Token de partida invalido." };
  }

  return { valid: true, runId, issuedAt };
};

/**
 * Hash do endereco IP com sal, usado apenas para controle de abuso.
 * O IP em claro nunca e gravado.
 */
export const hashIp = async (ip: string, secret: string) => {
  const data = encoder.encode(`${secret}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toBase64Url(new Uint8Array(digest)).slice(0, 22);
};
