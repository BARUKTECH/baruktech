"use client";

import { useCallback, useState } from "react";
import { GameShowcase } from "./GameShowcase";
import { Baruk01Player } from "./Baruk01Player";
import { GlobalRankingPanel } from "./ranking/GlobalRankingPanel";
import { RankingProvider } from "./ranking/RankingProvider";
import { useStoredBest } from "./baruk01/useStoredBest";

const GAME_ANCHOR = "baruk-01";
const RANKING_ANCHOR = "ranking-global";

const prefersReducedMotion = () => {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

const scrollToAnchor = (id: string) => {
  if (typeof document === "undefined") return;
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "center",
  });
};

/**
 * Composição completa do ROBÔ BIRD: apresentação, jogo e ranking global.
 * Usada na seção Laboratório e na página dedicada `/robo-bird`.
 */
export function RoBoBirdExperience({
  layout = "stacked",
}: {
  layout?: "stacked" | "split";
}) {
  const [startSignal, setStartSignal] = useState(0);
  const bestScore = useStoredBest();

  const handlePlay = useCallback(() => {
    scrollToAnchor(GAME_ANCHOR);
    // Pequeno atraso para a rolagem chegar antes do início do voo.
    window.setTimeout(() => setStartSignal((value) => value + 1), 220);
  }, []);

  const handleShowRanking = useCallback(() => {
    scrollToAnchor(RANKING_ANCHOR);
  }, []);

  return (
    <RankingProvider>
      <div className="relative">
        <GameShowcase
          bestScore={bestScore}
          onPlay={handlePlay}
          onShowRanking={handleShowRanking}
        />

        <div
          className={
            layout === "split"
              ? "mt-8 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-6"
              : "mt-8 grid gap-6"
          }
        >
          <div
            className={
              layout === "split" ? "lg:col-span-8" : undefined
            }
          >
            <Baruk01Player startSignal={startSignal} />
          </div>

          <div className={layout === "split" ? "lg:col-span-4" : undefined}>
            <GlobalRankingPanel />
          </div>
        </div>
      </div>
    </RankingProvider>
  );
}
