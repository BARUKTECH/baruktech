import type {
  Scenario,
  ScenarioFrame,
  ScenarioTransition,
} from "./types";
import { tropicalScenario } from "./tropical";
import { desertScenario } from "./desert";
import { alpineScenario } from "./alpine";
import { futureCityScenario } from "./futureCity";
import { waterfallScenario } from "./waterfall";
import { arcticScenario } from "./arctic";
import { lakesScenario } from "./lakes";

/**
 * Ordem de progressão dos cenários. O índice de cada um é a ordem de
 * aparição na partida e também a ordem em que o diretório de cenários os
 * apresenta.
 */
export const scenarios: readonly Scenario[] = [
  tropicalScenario,
  desertScenario,
  alpineScenario,
  futureCityScenario,
  waterfallScenario,
  arcticScenario,
  lakesScenario,
];

export const SCENARIO_COUNT = scenarios.length;

/** Duração da transição visual entre dois cenários, em segundos. */
export const SCENARIO_BLEND_SECONDS = 1.6;

/** Índice do cenário correspondente a uma pontuação. */
export const scenarioIndexForScore = (score: number): number => {
  let index = 0;
  for (let position = 0; position < scenarios.length; position += 1) {
    if (score >= scenarios[position].threshold) index = position;
  }
  return index;
};

/**
 * Controla a troca de cenários ao longo da partida.
 *
 * A transição é puramente visual: o motor do jogo (física, portais,
 * colisões e pontuação) não é alterado em nenhum momento.
 */
export class ScenarioDirector {
  /** Cenário de origem. */
  from = 0;
  /** Cenário de destino. */
  to = 0;
  /** 0 = apenas o cenário de origem, 1 = apenas o de destino. */
  blend = 1;

  update(score: number, delta: number) {
    const target = scenarioIndexForScore(score);

    if (target !== this.to) {
      this.from = this.to;
      this.to = target;
      this.blend = 0;
    }

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + delta / SCENARIO_BLEND_SECONDS);
      if (this.blend >= 1) {
        // Consolida a transição: a partir daqui apenas o cenário de destino
        // é desenhado, evitando o custo de desenhar dois cenários por quadro.
        this.from = this.to;
      }
    }
  }

  /** Reinicia para o primeiro cenário (usado ao iniciar uma partida). */
  reset() {
    this.from = 0;
    this.to = 0;
    this.blend = 1;
  }

  get transition(): ScenarioTransition {
    return { from: this.from, to: this.to, blend: this.blend };
  }
}

export type { Scenario, ScenarioFrame, ScenarioTransition };
