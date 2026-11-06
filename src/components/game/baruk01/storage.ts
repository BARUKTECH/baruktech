/**
 * Preferências persistidas no navegador.
 *
 * As chaves `baruk01:best` e `baruk01:sound` foram mantidas exatamente como
 * estavam para preservar o recorde pessoal e a preferência de áudio já
 * gravados pelos visitantes.
 */

export const BEST_KEY = "baruk01:best";
export const SOUND_KEY = "baruk01:sound";

/** Evento disparado quando o recorde pessoal muda, para sincronizar a interface. */
export const BEST_EVENT = "robo-bird:best";

export const readStoredBest = (): number => {
  if (typeof window === "undefined") return 0;
  try {
    const value = Number(window.localStorage.getItem(BEST_KEY) ?? "0");
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
};

export const writeStoredBest = (value: number) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Armazenamento indisponível: o recorde fica apenas em memória.
  }
  window.dispatchEvent(new CustomEvent(BEST_EVENT));
};

export const readSoundPreference = (): boolean => {
  if (typeof window === "undefined") return true;
  try {
    // `true` significa "silenciado". Sem preferência gravada, o áudio
    // começa desligado — política de autoplay dos navegadores.
    return window.localStorage.getItem(SOUND_KEY) !== "on";
  } catch {
    return true;
  }
};

export const writeSoundPreference = (muted: boolean) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_KEY, muted ? "off" : "on");
  } catch {
    // Armazenamento indisponível: mantém a preferência apenas em memória.
  }
};
