/**
 * Preferências persistidas no navegador.
 *
 * As chaves `baruk01:best` e `baruk01:sound` foram mantidas exatamente como
 * estavam para preservar o recorde pessoal e a preferência de áudio já
 * gravados pelos visitantes.
 */

export const BEST_KEY = "baruk01:best";
export const SOUND_KEY = "baruk01:sound";
export const MUSIC_KEY = "baruk01:music";
export const SFX_KEY = "baruk01:sfx";
export const VOLUME_KEY = "baruk01:volume";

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

/**
 * Preferências de áudio do sistema de som.
 *
 * Migração segura a partir da chave antiga `baruk01:sound`:
 * - "off" desliga música e efeitos;
 * - "on" (ou ausente) liga os dois, com volume padrão.
 */
export type AudioPreferences = {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  volume: number;
};

export const readAudioPreferences = (): AudioPreferences => {
  const fallback: AudioPreferences = {
    musicEnabled: true,
    sfxEnabled: true,
    volume: 0.7,
  };

  if (typeof window === "undefined") return fallback;

  try {
    const legacy = window.localStorage.getItem(SOUND_KEY);
    const music = window.localStorage.getItem(MUSIC_KEY);
    const sfx = window.localStorage.getItem(SFX_KEY);
    const rawVolume = window.localStorage.getItem(VOLUME_KEY);
    // `Number(null)` seria 0 (silencio), entao a ausencia e tratada
    // separadamente.
    const volume = rawVolume === null ? Number.NaN : Number(rawVolume);

    // Chave antiga manda: o visitante que havia desligado o som continua
    // com tudo desligado.
    if (legacy === "off" && music === null && sfx === null) {
      return { ...fallback, musicEnabled: false, sfxEnabled: false };
    }

    return {
      musicEnabled: music === null ? fallback.musicEnabled : music === "on",
      sfxEnabled: sfx === null ? fallback.sfxEnabled : sfx === "on",
      volume:
        Number.isFinite(volume) && volume >= 0 && volume <= 1
          ? volume
          : fallback.volume,
    };
  } catch {
    return fallback;
  }
};

export const writeAudioPreferences = (preferences: AudioPreferences) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      MUSIC_KEY,
      preferences.musicEnabled ? "on" : "off",
    );
    window.localStorage.setItem(
      SFX_KEY,
      preferences.sfxEnabled ? "on" : "off",
    );
    window.localStorage.setItem(
      VOLUME_KEY,
      String(Math.min(1, Math.max(0, preferences.volume))),
    );
    // Compatibilidade com versoes anteriores: a chave antiga reflete o
    // estado geral (ligado apenas se alguma categoria estiver ativa).
    window.localStorage.setItem(
      SOUND_KEY,
      preferences.musicEnabled || preferences.sfxEnabled ? "on" : "off",
    );
  } catch {
    // Armazenamento indisponível: mantém a preferência apenas em memória.
  }
};
