import { NoiseFactory, type NoiseKind } from "./noise";

/**
 * Grafo de audio do jogo.
 *
 *   fonte -> musicBus \
 *                     -> master -> compressor -> destination
 *   fonte -> sfxBus   /
 *
 * O compressor no final impede picos de volume (cliques) quando varios
 * efeitos tocam ao mesmo tempo.
 */
export class AudioGraph {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noise: NoiseFactory | null = null;

  private volumeValue = 0.7;
  private musicEnabled = true;
  private sfxEnabled = true;

  /** Cria o contexto se ainda nao existir. Devolve `null` no servidor. */
  ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    if (typeof window === "undefined") return null;

    const AudioContextClass =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;

    const context = new AudioContextClass();

    const master = context.createGain();
    master.gain.value = this.volumeValue;

    const music = context.createGain();
    music.gain.value = this.musicEnabled ? 1 : 0;

    const sfx = context.createGain();
    sfx.gain.value = this.sfxEnabled ? 1 : 0;

    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 16;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.25;

    music.connect(master);
    sfx.connect(master);
    master.connect(compressor);
    compressor.connect(context.destination);

    this.context = context;
    this.masterGain = master;
    this.musicGain = music;
    this.sfxGain = sfx;
    this.compressor = compressor;
    this.noise = new NoiseFactory(context);

    return context;
  }

  getContext(): AudioContext | null {
    return this.context;
  }

  getMasterBus(): GainNode | null {
    return this.musicGain;
  }

  getMusicBus(): GainNode | null {
    return this.musicGain;
  }

  getSfxBus(): GainNode | null {
    return this.sfxGain;
  }

  getNoise(kind: NoiseKind = "white"): AudioBuffer | null {
    if (!this.context || !this.noise) return null;
    return this.noise.get(kind);
  }

  setVolume(value: number) {
    this.volumeValue = Math.min(1, Math.max(0, value));
    const context = this.context;
    const master = this.masterGain;
    if (!context || !master) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(this.volumeValue, context.currentTime, 0.04);
  }

  getVolume() {
    return this.volumeValue;
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    const context = this.context;
    const gain = this.musicGain;
    if (!context || !gain) return;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.08);
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    const context = this.context;
    const gain = this.sfxGain;
    if (!context || !gain) return;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.03);
  }

  isMusicEnabled() {
    return this.musicEnabled;
  }

  isSfxEnabled() {
    return this.sfxEnabled;
  }

  async resume() {
    const context = this.ensureContext();
    if (context && context.state === "suspended") {
      try {
        await context.resume();
      } catch {
        // Alguns navegadores recusam o resume fora de um gesto do usuario.
      }
    }
    return context;
  }

  async suspend() {
    const context = this.context;
    if (!context || context.state !== "running") return;
    try {
      await context.suspend();
    } catch {
      // Suspensao pode falhar em alguns navegadores; ignorado de proposito.
    }
  }

  dispose() {
    this.noise?.dispose();
    this.noise = null;
    const context = this.context;
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.compressor = null;
    if (context) {
      void context.close().catch(() => {
        // Encerrar duas vezes nao e erro.
      });
    }
  }
}
