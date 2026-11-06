"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw, Trophy, WifiOff } from "lucide-react";
import { EMPTY_RANKING_STATE, type RankingState } from "./useGlobalRanking";
import { FOCUS_RANKING_EVENT } from "./events";
import {
  formatRankingDate,
  normalizePlayerName,
  validatePlayerName,
  NAME_MAX_LENGTH,
} from "@/lib/ranking-client";
import { cn } from "@/lib/utils";

const podiumStyles: Record<number, string> = {
  1: "border-cyan/45 bg-cyan/[0.09] shadow-[0_0_28px_-12px_rgba(0,207,255,0.7)]",
  2: "border-violet/45 bg-violet/[0.09] shadow-[0_0_28px_-12px_rgba(121,0,255,0.7)]",
  3: "border-blue/45 bg-blue/[0.08] shadow-[0_0_28px_-14px_rgba(8,123,255,0.65)]",
};

const rankStyles: Record<number, string> = {
  1: "text-cyan",
  2: "text-violet-soft",
  3: "text-blue-soft",
};

function RankRow({ entry }: { entry: { rank: number; name: string; score: number; createdAt: string } }) {
  const podium = entry.rank >= 1 && entry.rank <= 3;

  return (
    <li
      className={cn(
        "flex items-center gap-3 border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 transition-colors sm:gap-4 sm:px-4",
        podium && podiumStyles[entry.rank],
      )}
    >
      <span
        className={cn(
          "w-7 shrink-0 text-center font-mono text-xs tabular-nums leading-none tracking-[0.08em] text-muted",
          podium && "font-semibold",
          podium && rankStyles[entry.rank],
        )}
      >
        {String(entry.rank).padStart(2, "0")}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium leading-tight text-ink">
          {entry.name}
        </span>
        <span className="mt-0.5 block font-mono text-[8px] uppercase tracking-[0.16em] text-muted/70">
          {formatRankingDate(entry.createdAt)}
        </span>
      </span>

      <span className="shrink-0 font-mono text-sm tabular-nums leading-none text-ink">
        {entry.score}
        <span className="ml-1 text-[8px] uppercase tracking-[0.16em] text-muted/70">
          pts
        </span>
      </span>
    </li>
  );
}

function SkeletonRows() {
  return (
    <div aria-hidden="true" className="space-y-2">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-[46px] animate-pulse border border-white/[0.05] bg-white/[0.02]"
        />
      ))}
    </div>
  );
}

export function GlobalRankingPanel({
  ranking = EMPTY_RANKING_STATE,
}: {
  ranking?: RankingState;
}) {
  const {
    status,
    entries,
    updatedAt,
    errorMessage,
    refresh,
    qualification,
    pendingScore,
    formOpen,
    closeSubmission,
    submitState,
    submitMessage,
    submit,
  } = ranking;

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!formOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(timer);
  }, [formOpen]);

  // O jogo pede que este painel ganhe destaque quando o piloto qualifica.
  useEffect(() => {
    const onFocusRanking = () => {
      panelRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "center",
      });
      if (formOpen) {
        window.setTimeout(() => inputRef.current?.focus(), 220);
      }
    };

    window.addEventListener(FOCUS_RANKING_EVENT, onFocusRanking);
    return () => window.removeEventListener(FOCUS_RANKING_EVENT, onFocusRanking);
  }, [formOpen]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validatePlayerName(name);
    if (!validation.valid) {
      setNameError(validation.reason);
      return;
    }
    setNameError(null);
    await submit(validation.value);
  };

  const empty = status === "ready" && entries.length === 0;
  const failed = status === "error";

  return (
    <div
      ref={panelRef}
      id="ranking-global"
      className="relative scroll-mt-24 border border-white/10 bg-[#0a0c15]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/60 to-transparent"
      />

      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <Trophy
            size={14}
            strokeWidth={1.7}
            aria-hidden="true"
            className="text-cyan"
          />
          <h3 className="font-mono text-[9px] uppercase tracking-[0.22em] text-ink">
            Ranking global
          </h3>
          <span className="rounded-full border border-cyan/30 bg-cyan/10 px-2 py-0.5 font-mono text-[7px] uppercase tracking-[0.18em] text-cyan">
            Top 7
          </span>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          aria-label="Atualizar ranking global"
          className="grid h-8 w-8 place-items-center rounded-full border border-white/10 text-muted transition-colors hover:border-white/25 hover:text-ink"
        >
          <RefreshCw
            size={13}
            strokeWidth={1.7}
            aria-hidden="true"
            className={cn(
              status === "loading" && "animate-spin motion-reduce:animate-none",
            )}
          />
        </button>
      </div>

      <div className="px-4 py-4 sm:px-5 sm:py-5">
        {formOpen && pendingScore !== null && (
          <form
            onSubmit={handleSubmit}
            className="mb-4 border border-cyan/25 bg-cyan/[0.06] p-4"
          >
            <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-cyan">
              Resultado no top 7
            </p>
            <p className="mt-2 text-pretty text-xs leading-5 text-ink">
              Você fez <strong className="font-semibold">{pendingScore}</strong>{" "}
              pontos. Escolha o nome que ficará no ranking global.
            </p>

            <label
              htmlFor="ranking-player-name"
              className="mt-3 block font-mono text-[8px] uppercase tracking-[0.18em] text-muted"
            >
              Nome do piloto
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                id="ranking-player-name"
                name="playerName"
                type="text"
                autoComplete="off"
                maxLength={NAME_MAX_LENGTH}
                value={name}
                onChange={(event) => {
                  setName(normalizePlayerName(event.target.value));
                  setNameError(null);
                }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "ranking-name-error" : undefined}
                placeholder="Digite seu nome"
                className="h-10 min-w-0 flex-1 border border-white/15 bg-[#07080d] px-3 font-mono text-xs uppercase tracking-[0.12em] text-ink outline-none transition-colors placeholder:normal-case placeholder:tracking-normal placeholder:text-muted/50 focus:border-cyan/60"
              />
              <button
                type="submit"
                disabled={submitState === "submitting"}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 font-mono text-[9px] uppercase tracking-[0.18em] text-bg transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitState === "submitting" ? "Enviando…" : "Enviar"}
              </button>
            </div>

            {nameError && (
              <p
                id="ranking-name-error"
                className="mt-2 font-mono text-[8px] uppercase tracking-[0.14em] text-[#ff9db0]"
              >
                {nameError}
              </p>
            )}

            <button
              type="button"
              onClick={closeSubmission}
              className="mt-3 font-mono text-[8px] uppercase tracking-[0.16em] text-muted/80 underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              Agora não
            </button>
          </form>
        )}

        {status === "loading" && <SkeletonRows />}

        {failed && (
          <div className="border border-[#ff9db0]/25 bg-[#ff9db0]/[0.06] p-4">
            <p className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.18em] text-[#ff9db0]">
              <WifiOff size={12} strokeWidth={1.8} aria-hidden="true" />
              Ranking indisponível
            </p>
            <p className="mt-2 text-pretty text-xs leading-5 text-muted">
              {errorMessage ??
                "Não foi possível consultar o ranking global agora. O jogo continua funcionando normalmente."}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-4 font-mono text-[9px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-white/30"
            >
              <RefreshCw size={11} strokeWidth={1.9} aria-hidden="true" />
              Tentar de novo
            </button>
          </div>
        )}

        {empty && (
          <div className="border border-white/[0.07] bg-white/[0.02] p-5 text-center">
            <p className="font-mono text-[8px] uppercase tracking-[0.22em] text-violet-soft">
              Nenhum resultado ainda
            </p>
            <p className="mx-auto mt-2 max-w-xs text-pretty text-xs leading-5 text-muted">
              O ranking global está vazio. Seja o primeiro piloto a entrar no
              top 7.
            </p>
          </div>
        )}

        {status === "ready" && entries.length > 0 && (
          <ol className="space-y-2">
            {entries.map((entry) => (
              <RankRow key={`${entry.rank}-${entry.createdAt}-${entry.name}`} entry={entry} />
            ))}
          </ol>
        )}

        {qualification && !qualification.qualifies && pendingScore !== null && (
          <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.16em] text-muted/80">
            {pendingScore} pontos não entraram no top 7
            {qualification.threshold !== null
              ? ` · corte em ${qualification.threshold}`
              : ""}
          </p>
        )}

        <p
          role="status"
          aria-live="polite"
          className="mt-3 min-h-[1rem] font-mono text-[8px] uppercase tracking-[0.16em] text-muted/80"
        >
          {submitMessage ??
            (updatedAt
              ? `Atualizado em ${formatRankingDate(updatedAt)}`
              : "")}
        </p>
      </div>
    </div>
  );
}
