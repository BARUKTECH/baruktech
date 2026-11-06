/**
 * Contrato dos cenários do ROBÔ BIRD.
 *
 * Um cenário desenha apenas a camada de fundo (céu, paisagem, solo). Ele
 * nunca toca na física, nos portais, nas colisões ou na pontuação — o motor
 * do jogo permanece idêntico em todos os ambientes.
 */

export type ScenarioFrame = {
  ctx: CanvasRenderingContext2D;
  /** Largura do mundo em pixels (varia com a tela). */
  width: number;
  /** Altura do mundo (600px). */
  height: number;
  /** Linha do horizonte (altura menos a faixa de solo). */
  horizon: number;
  /** Distância percorrida — usada no parallax. */
  distance: number;
  /** Tempo do jogo em segundos. */
  time: number;
  /** Velocidade atual do robô. */
  speed: number;
  /** Pontuação atual. */
  score: number;
  /** `true` quando o sistema pede movimento reduzido. */
  reducedMotion: boolean;
};

export type Scenario = {
  id: string;
  /** Nome exibido na interface. */
  name: string;
  /** Pontuação mínima para entrar neste cenário. */
  threshold: number;
  /** Cor de destaque usada na interface. */
  accent: string;
  /**
   * Intensidade da vinheta aplicada sobre o cenário (0 a 1).
   * Cenas diurnas usam valores baixos para não escurecer o dia.
   */
  vignette?: number;
  draw(frame: ScenarioFrame): void;
};

/** Estado da transição entre dois cenários. */
export type ScenarioTransition = {
  /** Cenário de origem (desenhado por completo). */
  from: number;
  /** Cenário de destino (desenhado por cima). */
  to: number;
  /** 0 = só o cenário de origem, 1 = só o de destino. */
  blend: number;
};
