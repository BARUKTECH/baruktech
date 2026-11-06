/**
 * Evento global usado para levar o visitante até o painel de ranking global.
 * Permite que o jogo (que vive dentro do canvas) acione a interface de
 * ranking sem acoplar os dois componentes por props.
 */
export const FOCUS_RANKING_EVENT = "robo-bird:focus-ranking";

export function requestRankingFocus() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(FOCUS_RANKING_EVENT));
}
