import { AudioGraph } from "./audio/graph";
import { MusicEngine } from "./audio/music";
import { SfxEngine, type SoundName } from "./audio/sfx";

export type { SoundName };

/**
 * Fachada do sistema de audio do ROBÔ BIRD.
 *
 * Mantem a API publica original (`enabled`, `setEnabled`, `unlock`, `play`,
 * `dispose`) e adiciona controle independente de musica, de efeitos e de
 * volume geral.
 *
 * Regras:
 * - o `AudioContext` so nasce depois de um gesto do usuario;
 * - musica e efeitos tem barramentos separados;
 * - um compressor no master evita picos de volume;
 * - `dispose()` encerra o contexto e para o agendador da trilha.
 */
export class GameAudio {
  /** `false` desliga o sistema de audio por completo. */
  enabled = false;

  private readonly graph = new AudioGraph();
  private readonly music: MusicEngine;
  private readonly sfx: SfxEngine;

  private musicEnabled = true;
  private sfxEnabled = true;
  private musicStarted = false;
  private stateListenerAttached = false;

  constructor() {
    this.music = new MusicEngine(this.graph);
    this.sfx = new SfxEngine(this.graph);
  }

  /** Liga ou desliga o sistema inteiro (compatibilidade com a API antiga). */
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.music.stop();
      this.musicStarted = false;
      void this.graph.suspend();
      return;
    }
    this.ensureContext();
  }

  /** Deve ser chamado dentro de um gesto do usuario. */
  unlock() {
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context) return;

    if (context.state === "suspended") {
      // `resume()` e assincrono: a trilha so pode comecar depois que o
      // contexto realmente estiver rodando.
      void context
        .resume()
        .then(() => this.syncMusicState())
        .catch(() => {
          // O navegador pode recusar o resume fora de um gesto.
        });
      return;
    }

    this.syncMusicState();
  }

  /** Toca um efeito. `intensity` (0 a 1) refina o timbre conforme a partida. */
  play(sound: SoundName, intensity = 0) {
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context || context.state !== "running") return;
    if (!this.sfxEnabled) return;
    this.sfx.play(sound, intensity);
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    this.graph.setMusicEnabled(enabled);
    if (!enabled) {
      this.music.stop();
      this.musicStarted = false;
      return;
    }
    this.syncMusicState();
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    this.graph.setSfxEnabled(enabled);
  }

  isMusicEnabled() {
    return this.musicEnabled;
  }

  isSfxEnabled() {
    return this.sfxEnabled;
  }

  setVolume(value: number) {
    this.graph.setVolume(value);
  }

  getVolume() {
    return this.graph.getVolume();
  }

  /** Define o humor musical a partir do cenario ativo. */
  setScenario(index: number) {
    this.music.setMood(index);
    this.syncMusicState();
  }

  /** Define a intensidade da musica conforme a pontuacao. */
  setIntensity(value: number) {
    this.music.setIntensity(value);
  }

  /** Inicia (ou mantem) a trilha sonora. */
  startMusic() {
    if (!this.enabled || !this.musicEnabled) return;
    this.syncMusicState();
  }

  /** Estado do contexto de audio: `null` enquanto nenhum foi criado. */
  getContextState(): AudioContextState | null {
    return this.graph.getContext()?.state ?? null;
  }

  /** `true` quando o agendador da trilha esta ativo. */
  isMusicRunning(): boolean {
    return this.music.isRunning;
  }

  /** Pausa a trilha sonora sem encerrar o sistema de audio. */
  stopMusic() {
    this.music.stop();
    this.musicStarted = false;
  }

  dispose() {
    this.music.dispose();
    this.graph.dispose();
    this.musicStarted = false;
    this.enabled = false;
  }

  private ensureContext() {
    const context = this.graph.ensureContext();
    if (context && !this.stateListenerAttached) {
      this.stateListenerAttached = true;
      context.addEventListener("statechange", () => this.syncMusicState());
    }
    return context;
  }

  /** A trilha so toca quando ha contexto rodando e musica habilitada. */
  private syncMusicState() {
    const context = this.graph.getContext();
    if (!context || context.state !== "running" || !this.musicEnabled) {
      if (this.musicStarted) {
        this.music.stop();
        this.musicStarted = false;
      }
      return;
    }
    if (!this.musicStarted) {
      this.music.start();
      this.musicStarted = true;
    }
  }
}
