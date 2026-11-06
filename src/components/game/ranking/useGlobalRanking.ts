"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkEligibility,
  fetchRanking,
  requestRunTicket,
  submitScore,
  validatePlayerName,
  type RankingEntry,
  type RankingQualification,
  type RankingResult,
  type RankingRunTicket,
  type RankingSnapshot,
} from "@/lib/ranking-client";

export type RankingStatus = "idle" | "loading" | "ready" | "error";
export type RankingSubmitState = "idle" | "submitting" | "done" | "error";

/**
 * Estado do ranking global.
 *
 * E um objeto simples (e nao um contexto React) porque o Vintext renderiza
 * os componentes de cliente em dois renderizadores durante o
 * desenvolvimento, e o React desaconselha compartilhar um contexto entre
 * renderizadores diferentes.
 */
export type RankingState = {
  status: RankingStatus;
  entries: RankingEntry[];
  updatedAt: string | null;
  errorMessage: string | null;
  refresh: () => Promise<void>;

  ticket: RankingRunTicket | null;
  beginRun: () => void;

  qualification: RankingQualification | null;
  pendingScore: number | null;
  formOpen: boolean;
  evaluateScore: (score: number) => Promise<RankingQualification | null>;
  closeSubmission: () => void;

  submitState: RankingSubmitState;
  submitMessage: string | null;
  submit: (name: string) => Promise<boolean>;
};

/** Estado inerte usado quando o ranking nao esta disponivel. */
export const EMPTY_RANKING_STATE: RankingState = {
  status: "idle",
  entries: [],
  updatedAt: null,
  errorMessage: null,
  refresh: async () => {},
  ticket: null,
  beginRun: () => {},
  qualification: null,
  pendingScore: null,
  formOpen: false,
  evaluateScore: async () => null,
  closeSubmission: () => {},
  submitState: "idle",
  submitMessage: null,
  submit: async () => false,
};

/**
 * Controla o ranking global: consulta, elegibilidade e envio.
 *
 * Nenhuma falha aqui impede uma partida: todos os erros viram estado de
 * interface e o jogo continua funcionando normalmente.
 */
export function useGlobalRanking(): RankingState {
  const [status, setStatus] = useState<RankingStatus>("loading");
  const [entries, setEntries] = useState<RankingEntry[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ticket, setTicket] = useState<RankingRunTicket | null>(null);
  const [qualification, setQualification] =
    useState<RankingQualification | null>(null);
  const [pendingScore, setPendingScore] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitState, setSubmitState] = useState<RankingSubmitState>("idle");
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applySnapshot = useCallback(
    (result: RankingResult<RankingSnapshot>) => {
      if (!mountedRef.current) return;

      if (result.ok) {
        setEntries(result.data.entries);
        setUpdatedAt(result.data.updatedAt);
        setErrorMessage(null);
        setStatus("ready");
        return;
      }

      setEntries([]);
      setErrorMessage(result.message);
      setStatus("error");
    },
    [],
  );

  const refresh = useCallback(async () => {
    applySnapshot(await fetchRanking());
  }, [applySnapshot]);

  const refreshWithLoading = useCallback(async () => {
    setStatus("loading");
    await refresh();
  }, [refresh]);

  // Carga inicial. As atualizacoes de estado acontecem dentro do callback
  // assincrono da promise, nunca de forma sincrona no corpo do efeito.
  useEffect(() => {
    let cancelled = false;

    void fetchRanking().then((result) => {
      if (cancelled) return;
      applySnapshot(result);
    });

    return () => {
      cancelled = true;
    };
  }, [applySnapshot]);

  const beginRun = useCallback(() => {
    setQualification(null);
    setPendingScore(null);
    setFormOpen(false);
    setSubmitState("idle");
    setSubmitMessage(null);

    // O ticket e best-effort: se o servidor nao responder, o jogo segue
    // normalmente e apenas o envio ao ranking fica indisponivel.
    void requestRunTicket().then((result) => {
      if (!mountedRef.current) return;
      if (result.ok) setTicket(result.data);
    });
  }, []);

  const evaluateScore = useCallback(async (score: number) => {
    const result = await checkEligibility(score);
    if (!mountedRef.current) return null;

    if (!result.ok) {
      setQualification(null);
      setPendingScore(null);
      setFormOpen(false);
      return null;
    }

    setQualification(result.data);
    setPendingScore(score);
    setFormOpen(result.data.qualifies);
    return result.data;
  }, []);

  const closeSubmission = useCallback(() => {
    setFormOpen(false);
  }, []);

  const submit = useCallback(
    async (name: string) => {
      const validation = validatePlayerName(name);
      if (!validation.valid) {
        setSubmitState("error");
        setSubmitMessage(validation.reason);
        return false;
      }

      if (pendingScore === null) {
        setSubmitState("error");
        setSubmitMessage("Nenhuma pontuacao pendente para enviar.");
        return false;
      }

      if (!ticket) {
        setSubmitState("error");
        setSubmitMessage(
          "Nao foi possivel validar esta partida. O ranking pode estar indisponivel.",
        );
        return false;
      }

      setSubmitState("submitting");
      setSubmitMessage(null);

      const result = await submitScore({
        name: validation.value,
        score: pendingScore,
        runId: ticket.runId,
        token: ticket.token,
      });

      if (!mountedRef.current) return false;

      if (!result.ok) {
        setSubmitState("error");
        setSubmitMessage(result.message);
        return false;
      }

      setEntries(result.data.entries);
      setUpdatedAt(result.data.updatedAt);
      setStatus("ready");
      setErrorMessage(null);
      setSubmitState("done");
      setSubmitMessage("Resultado registrado no ranking global.");
      setFormOpen(false);
      setPendingScore(null);
      setQualification(null);
      return true;
    },
    [pendingScore, ticket],
  );

  return {
    status,
    entries,
    updatedAt,
    errorMessage,
    refresh: refreshWithLoading,
    ticket,
    beginRun,
    qualification,
    pendingScore,
    formOpen,
    evaluateScore,
    closeSubmission,
    submitState,
    submitMessage,
    submit,
  };
}
