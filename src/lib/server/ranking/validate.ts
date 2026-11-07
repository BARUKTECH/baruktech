/**
 * Validacao e normalizacao dos dados do ranking.
 *
 * Toda a validacao acontece no servidor. O cliente tambem valida, mas apenas
 * para dar retorno imediato — a decisao final e sempre do servidor.
 */

export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 18;

/**
 * Tempo maximo que uma partida pode durar.
 *
 * Limite deliberadamente curto: quanto maior a janela, maior a pontuacao que
 * um script conseguiria Forjar simply esperando (o limite de plausibilidade
 * cresce com o tempo decorrido). Uma partida real dura de segundos a poucos
 * minutos, e 30 minutos ja e folgado.
 */
export const MAX_RUN_DURATION_MS = 30 * 60 * 1000;
/** Duracao minima considerada plausivel para uma partida pontuada. */
export const MIN_RUN_DURATION_MS = 400;
/** Teto absoluto de pontuacao aceita pelo servidor. */
export const MAX_SCORE = 1000;

/**
 * Velocidade maxima teorica de pontuacao do jogo, em pontos por segundo.
 *
 * O portao mais proximo do robo esta a `gateSpacing = largura * 0,44`
 * pixels de distancia e o robo avanca a `velocidade = largura * 0,4`
 * pixels por segundo no regime mais rapido. Logo o maximo e
 * `0,4 / 0,44 = 0,909` portoes por segundo, independente da resolucao.
 *
 * Usamos 1,0 ponto por segundo: uma folga de cerca de 10% sobre o maximo
 * teorico, suficiente para nunca rejeitar uma partida legitima.
 */
export const MAX_SCORE_RATE = 1;

/** Tolerancia em pontos para o tempo de partida. */
export const SCORE_GRACE = 2;

/**
 * Normaliza o nome do jogador.
 * Remove controles, colapsa espacos e limita o tamanho.
 */
export const normalizeName = (raw: unknown): string => {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH);
};

export type NameValidation =
  | { valid: true; value: string }
  | { valid: false; reason: string };

/**
 * Valida o nome do jogador.
 *
 * Aceita letras, numeros, espaco, ponto, hifen e sublinhado. Nomes
 * composed apenas de digitos sao recusados para evitar entradas que so
 * seem identificadores.
 */
export const validateName = (raw: unknown): NameValidation => {
  const value = normalizeName(raw);

  if (value.length < NAME_MIN_LENGTH) {
    return {
      valid: false,
      reason: `O nome precisa ter pelo menos ${NAME_MIN_LENGTH} caracteres.`,
    };
  }
  if (!/^[\p{L}\p{N} _.\-]+$/u.test(value)) {
    return {
      valid: false,
      reason:
        "Use apenas letras, numeros, espaco, ponto, hifen ou sublinhado.",
    };
  }
  if (/^\d+$/.test(value)) {
    return { valid: false, reason: "O nome nao pode ser apenas numeros." };
  }

  return { valid: true, value };
};

/**
 * Maior pontuacao plausivel para uma partida com a duracao informada.
 */
export const maxPlausibleScore = (durationMs: number): number => {
  const seconds = Math.max(0, durationMs) / 1000;
  return Math.floor(seconds * MAX_SCORE_RATE) + SCORE_GRACE;
};

export type ScoreValidation =
  | { valid: true; value: number }
  | { valid: false; reason: string };

/**
 * Valida a pontuacao contra o tempo real da partida.
 */
export const validateScore = (
  raw: unknown,
  durationMs: number,
): ScoreValidation => {
  const score = Number(raw);
  if (!Number.isFinite(score)) {
    return { valid: false, reason: "Pontuacao invalida." };
  }
  const value = Math.trunc(score);
  if (value < 1) {
    return {
      valid: false,
      reason: "Pontuacao invalida. E preciso marcar pelo menos um ponto.",
    };
  }
  if (value > MAX_SCORE) {
    return { valid: false, reason: "Pontuacao fora do limite permitido." };
  }
  if (durationMs < MIN_RUN_DURATION_MS) {
    return {
      valid: false,
      reason: "Partida curta demais para ser valida.",
    };
  }
  if (durationMs > MAX_RUN_DURATION_MS) {
    return {
      valid: false,
      reason: "Partida expirada. Inicie uma nova partida.",
    };
  }
  const limit = maxPlausibleScore(durationMs);
  if (value > limit) {
    return {
      valid: false,
      reason: `Pontuacao acima do limite plausivel para ${Math.round(
        durationMs / 1000,
      )}s de partida (maximo ${limit}).`,
    };
  }
  return { valid: true, value };
};

/** Identificador de partida: UUID simples, apenas hex e hifens. */
export const validateRunId = (raw: unknown): string | null => {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!/^[a-f0-9-]{16,64}$/i.test(value)) return null;
  return value;
};
