"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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

export type RankingContextValue = {
  /** Estado da consulta do ranking. */
  status: RankingStatus;
  entries: RankingEntry[];
  updatedAt: string | null;
  errorMessage: string | null;
  /** Recarrega o ranking a partir do servidor. */
  refresh: () => Promise<void>;

  /** Ticket da partida atual (emitido pelo servidor no início do voo). */
  ticket: RankingRunTicket | null;
  /** Registra o início de uma partida e solicita um ticket ao servidor. */
  beginRun: () => void;

  /** Resultado da verificação de elegibilidade da última pontuação. */
  qualification: RankingQualification | null;
  /** Pontuação aguardando envio. */
  pendingScore: number | null;
  /** `true` quando o formulário de nome deve ser exibido. */
  formOpen: boolean;
  /** Avalia uma pontuação e abre o formulário se ela entrar no TOP 7. */
  evaluateScore: (score: number) => Promise<RankingQualification | null>;
  /** Fecha o formulário sem enviar. */
  closeSubmission: () => void;

  /** Estado do envio em andamento. */
  submitState: RankingSubmitState;
  submitMessage: string | null;
  /** Envia o resultado com o nome informado. */
  submit: (name: string) => Promise<boolean>;
};

const RankingContext = createContext<RankingContextValue | null>(null);

const FALLBACK_VALUE: RankingContextValue = {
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

export function RankingProvider({ children }: { children: ReactNode }) {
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

  /**
   * Recarga manual (botão "Atualizar"). O estado "loading" é aplicado no
   * handler do clique, fora do ciclo de renderização.
   */
  const refreshWithLoading = useCallback(async () => {
    setStatus("loading");
    await refresh();
  }, [refresh]);

  // Carga inicial. As atualizações de estado acontecem dentro do callback
  // assíncrono da promise, nunca de forma síncrona no corpo do efeito.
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

    // O ticket é best-effort: se o servidor não responder, o jogo segue
    // normalmente e apenas o envio ao ranking fica indisponível.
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
        setSubmitMessage("Nenhuma pontuação pendente para enviar.");
        return false;
      }

      if (!ticket) {
        setSubmitState("error");
        setSubmitMessage(
          "Não foi possível validar esta partida. O ranking pode estar indisponível.",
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

  const value = useMemo<RankingContextValue>(
    () => ({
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
    }),
    [
      status,
      entries,
      updatedAt,
      errorMessage,
      refreshWithLoading,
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
    ],
  );

  return (
    <RankingContext.Provider value={value}>{children}</RankingContext.Provider>
  );
}

/**
 * Acesso ao ranking global. Fora de um `RankingProvider` devolve um objeto
 * inerte, para que o jogo continue funcionando mesmo sem a camada social.
 */
export function useRanking(): RankingContextValue {
  return useContext(RankingContext) ?? FALLBACK_VALUE;
}
