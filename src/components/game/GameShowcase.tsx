"use client";

import { Gamepad2, Play, Trophy } from "lucide-react";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { labExperiment } from "@/content/lab";
import { cn } from "@/lib/utils";

type GameShowcaseProps = {
  /** Personal best já carregado do `localStorage`. */
  bestScore?: number;
  /** Dispara o início da partida. */
  onPlay?: () => void;
  /** Leva o visitante até o ranking global. */
  onShowRanking?: () => void;
  className?: string;
};

const controls = [
  { keys: ["Espaço", "↑", "W"], label: "Subir" },
  { keys: ["P"], label: "Pausar" },
];

export function GameShowcase({
  bestScore = 0,
  onPlay,
  onShowRanking,
  className,
}: GameShowcaseProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden border border-white/10 bg-[#0a0c15]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_18%_0%,rgba(0,207,255,0.13),transparent_62%),radial-gradient(ellipse_60%_70%_at_88%_12%,rgba(121,0,255,0.16),transparent_66%)]"
      />
      <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0" />
      <CornerMarks className="opacity-70" />

      <div className="relative grid gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-10 lg:py-12">
        <div className="lg:col-span-7">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/[0.08] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.2em] text-cyan">
              <span
                aria-hidden="true"
                className="status-dot h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00cfff]"
              />
              Jogo online
            </span>
            <span className="font-mono text-[8px] uppercase tracking-[0.24em] text-muted/80">
              {labExperiment.stage}
            </span>
          </p>

          <h2 className="mt-5 font-display text-[clamp(2.4rem,7vw,4.6rem)] font-medium leading-[0.92] tracking-[-0.045em] text-ink">
            ROBÔ BIRD
            <span className="mt-1 block text-gradient">#BARUKTECH</span>
          </h2>

          <p className="mt-5 max-w-xl text-pretty text-sm leading-6 text-muted sm:text-base sm:leading-7">
            Pilot a unidade pelo vão das comportas de energia e atravesse sete
            cenários diurnos — da praia tropical às montanhas sobre o lago. A
            velocidade cresce a cada ponto e o top 7 global espera o seu
            nome.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-violet via-blue to-cyan px-7 font-mono text-[10px] uppercase tracking-[0.2em] text-white shadow-[0_18px_50px_-20px_rgba(121,0,255,0.95)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-soft"
            >
              <Play
                size={14}
                strokeWidth={2.2}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5"
              />
              Jogar agora
            </button>

            <button
              type="button"
              onClick={onShowRanking}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-white/15 px-6 font-mono text-[10px] uppercase tracking-[0.2em] text-ink transition-colors hover:border-cyan/50 hover:text-cyan"
            >
              <Trophy size={13} strokeWidth={1.9} aria-hidden="true" />
              Ver ranking global
            </button>
          </div>

          <dl className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.2em] text-muted/70">
                Seu recorde
              </dt>
              <dd className="mt-1 font-display text-xl leading-none tabular-nums text-ink">
                {bestScore > 0 ? `${bestScore} pts` : "—"}
              </dd>
            </div>
            <span aria-hidden="true" className="h-8 w-px bg-white/10" />
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.2em] text-muted/70">
                Cenários
              </dt>
              <dd className="mt-1 font-display text-xl leading-none tabular-nums text-ink">
                7
              </dd>
            </div>
            <span aria-hidden="true" className="h-8 w-px bg-white/10" />
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.2em] text-muted/70">
                Ranking
              </dt>
              <dd className="mt-1 font-display text-xl leading-none tabular-nums text-ink">
                Top 7
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <p className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.22em] text-violet-soft">
              <Gamepad2 size={12} strokeWidth={1.9} aria-hidden="true" />
              Como jogar
            </p>

            <p className="mt-3 text-pretty text-xs leading-5 text-muted">
              Toque ou pressione uma tecla para subir. Passe pelo vão central
              de cada comporta para marcar ponto. Errou a colisão, o voo
              acaba.
            </p>

            <ul className="mt-5 space-y-2.5">
              {controls.map((control) => (
                <li
                  key={control.label}
                  className="flex items-center gap-3 text-xs text-muted"
                >
                  <span className="flex shrink-0 gap-1">
                    {control.keys.map((key) => (
                      <kbd
                        key={key}
                        className="rounded-[4px] border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8px] leading-none text-ink/80"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                  <span>{control.label}</span>
                </li>
              ))}
              <li className="flex items-center gap-3 text-xs text-muted">
                <span className="shrink-0 rounded-[4px] border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8px] leading-none text-ink/80">
                  Toque
                </span>
                <span>Subir no celular</span>
              </li>
            </ul>

            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="font-mono text-[8px] uppercase leading-4 tracking-[0.16em] text-muted/70">
                Dificuldade progressiva · sete cenários · trilha sonora
                procedural
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
