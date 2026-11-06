"use client";

import { useSyncExternalStore } from "react";
import { BEST_EVENT, readStoredBest } from "./storage";

const subscribe = (onChange: () => void) => {
  window.addEventListener(BEST_EVENT, onChange);
  // Reflete mudanças feitas em outra aba do navegador.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(BEST_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const getSnapshot = () => readStoredBest();
const getServerSnapshot = () => 0;

/**
 * Lê o recorde pessoal do navegador de forma segura para renderização
 * (snapshot no servidor é sempre 0, evitando divergência de hidratação).
 */
export function useStoredBest(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
