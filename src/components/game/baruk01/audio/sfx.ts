import type { AudioGraph } from "./graph";

/**
 * Efeitos sonoros do jogo.
 *
 * Todos sao sintetizados (nenhum arquivo de audio), com tres protecoes para
 * nao cansar:
 *
 * 1. variacao aleatoria de tom em cada disparo (evita repeticao mecanica);
 * 2. intervalo minimo por som (throttle) e limite de vozes simultaneas;
 * 3. volume baixo por padrao e barramento de efeitos separado da musica.
 */

export type SoundName =
  | "flap"
  | "score"
  | "hit"
  | "best"
  | "portal"
  | "combo"
  | "warn"
  | "scenario"
  | "special";

/** Intervalo minimo entre disparos do mesmo som, em segundos. */
const THROTTLE: Record<SoundName, number> = {
  flap: 0.05,
  score: 0.04,
  hit: 0.4,
  best: 0.6,
  portal: 0.08,
  combo: 0.12,
  warn: 0.5,
  scenario: 0.9,
  special: 0.25,
};

/** Volume relativo de cada som dentro do barramento de efeitos. */
const LEVEL: Record<SoundName, number> = {
  flap: 0.16,
  score: 0.2,
  hit: 0.34,
  best: 0.3,
  portal: 0.16,
  combo: 0.24,
  warn: 0.1,
  scenario: 0.24,
  special: 0.26,
};

const MAX_VOICES = 14;

export class SfxEngine {
  private lastPlayed = new Map<SoundName, number>();
  private activeVoices = 0;

  constructor(private readonly graph: AudioGraph) {}

  play(sound: SoundName, intensity = 0) {
    const context = this.graph.getContext();
    const bus = this.graph.getSfxBus();
    if (!context || !bus || context.state !== "running") return;

    const now = context.currentTime;

    // Throttle: evita que o mesmo som se sobreponha.
    const last = this.lastPlayed.get(sound) ?? -Infinity;
    if (now - last < THROTTLE[sound]) return;

    // Limite de vozes: descarta o efeito quando o jogo esta sobrecarregado.
    if (this.activeVoices >= MAX_VOICES) return;

    this.lastPlayed.set(sound, now);
    this.activeVoices += 1;

    try {
      switch (sound) {
        case "flap":
          this.playFlap(context, bus, now, intensity);
          break;
        case "portal":
          this.playPortal(context, bus, now);
          break;
        case "score":
          this.playScore(context, bus, now, intensity);
          break;
        case "combo":
          this.playCombo(context, bus, now, intensity);
          break;
        case "best":
          this.playBest(context, bus, now);
          break;
        case "warn":
          this.playWarn(context, bus, now);
          break;
        case "hit":
          this.playHit(context, bus, now);
          break;
        case "scenario":
          this.playScenario(context, bus, now);
          break;
        case "special":
          this.playSpecial(context, bus, now);
          break;
      }
    } finally {
      // A voz e liberada junto com o fim do efeito mais longo.
      const release = Math.max(0.12, LEVEL[sound] * 2.2);
      window.setTimeout(() => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      }, release * 1000);
    }
  }

  /** Leve variacao de tom para o mesmo som nao soar identico a cada vez. */
  private vary(base: number, amount = 0.035) {
    return base * (1 + (Math.random() * 2 - 1) * amount);
  }

  private playFlap(
    context: AudioContext,
    bus: GainNode,
    start: number,
    intensity: number,
  ) {
    // Propulsor: ruido curto filtrado + varredura grave.
    const brightness = 1 + intensity * 0.6;
    const noiseBuffer = this.graph.getNoise("soft");
    if (noiseBuffer) {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      source.playbackRate.value = 1.4;

      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900 * brightness, start);
      filter.frequency.exponentialRampToValueAtTime(
        2600 * brightness,
        start + 0.14,
      );
      filter.Q.value = 1.4;

      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(LEVEL.flap * 0.55, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      source.start(start, Math.random() * 0.5);
      source.stop(start + 0.2);
    }

    this.tone(context, bus, {
      type: "sawtooth",
      from: this.vary(180 + intensity * 40),
      to: this.vary(92),
      duration: 0.13,
      volume: LEVEL.flap * 0.7,
      start,
    });
  }

  private playPortal(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    // Passagem pelo portal: varredura de ruido com filtro abrindo.
    const noiseBuffer = this.graph.getNoise("soft");
    if (noiseBuffer) {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;

      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(380, start);
      filter.frequency.exponentialRampToValueAtTime(3200, start + 0.22);
      filter.Q.value = 3.2;

      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(LEVEL.portal * 0.8, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      source.start(start, Math.random() * 0.5);
      source.stop(start + 0.34);
    }

    this.tone(context, bus, {
      type: "triangle",
      from: this.vary(660),
      to: this.vary(1320),
      duration: 0.2,
      volume: LEVEL.portal * 0.5,
      start,
    });
  }

  private playScore(
    context: AudioContext,
    bus: GainNode,
    start: number,
    intensity: number,
  ) {
    const base = this.vary(880 + intensity * 220);
    this.tone(context, bus, {
      type: "sine",
      from: base,
      to: base,
      duration: 0.09,
      volume: LEVEL.score * 0.7,
      start,
    });
    this.tone(context, bus, {
      type: "sine",
      from: this.vary(base * 1.5),
      to: this.vary(base * 1.5),
      duration: 0.14,
      volume: LEVEL.score * 0.5,
      start: start + 0.06,
    });
  }

  private playCombo(
    context: AudioContext,
    bus: GainNode,
    start: number,
    intensity: number,
  ) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const offset = Math.min(notes.length - 1, Math.floor(intensity * 4));
    notes.forEach((frequency, index) => {
      if (index > offset) return;
      this.tone(context, bus, {
        type: "triangle",
        from: this.vary(frequency),
        to: this.vary(frequency),
        duration: 0.16,
        volume: LEVEL.combo * 0.55,
        start: start + index * 0.055,
      });
    });
  }

  private playBest(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((frequency, index) => {
      this.tone(context, bus, {
        type: "triangle",
        from: frequency,
        to: frequency,
        duration: 0.24,
        volume: LEVEL.best * (0.5 + index * 0.08),
        start: start + index * 0.085,
      });
    });
  }

  private playWarn(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    // Alerta discreto de proximidade: duas notas agudas e curtas.
    this.tone(context, bus, {
      type: "square",
      from: 1760,
      to: 1760,
      duration: 0.05,
      volume: LEVEL.warn,
      start,
    });
    this.tone(context, bus, {
      type: "square",
      from: 2093,
      to: 2093,
      duration: 0.05,
      volume: LEVEL.warn * 0.8,
      start: start + 0.07,
    });
  }

  private playHit(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    const noiseBuffer = this.graph.getNoise("white");
    if (noiseBuffer) {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;

      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2600, start);
      filter.frequency.exponentialRampToValueAtTime(220, start + 0.4);

      const gain = context.createGain();
      gain.gain.setValueAtTime(LEVEL.hit, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      source.start(start, Math.random() * 0.4);
      source.stop(start + 0.46);
    }

    this.tone(context, bus, {
      type: "sine",
      from: 170,
      to: 42,
      duration: 0.45,
      volume: LEVEL.hit * 0.8,
      start,
    });
  }

  private playScenario(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    // Mudanca de cenario: varredura Harmonica ascendente.
    [392, 523.25, 659.25, 783.99].forEach((frequency, index) => {
      this.tone(context, bus, {
        type: "sine",
        from: frequency,
        to: frequency * 1.5,
        duration: 0.4,
        volume: LEVEL.scenario * 0.45,
        start: start + index * 0.07,
      });
    });
  }

  private playSpecial(
    context: AudioContext,
    bus: GainNode,
    start: number,
  ) {
    this.tone(context, bus, {
      type: "triangle",
      from: 1200,
      to: 1800,
      duration: 0.18,
      volume: LEVEL.special * 0.6,
      start,
    });
    this.tone(context, bus, {
      type: "sine",
      from: 1800,
      to: 2400,
      duration: 0.22,
      volume: LEVEL.special * 0.4,
      start: start + 0.1,
    });
  }

  private tone(
    context: AudioContext,
    destination: AudioNode,
    options: {
      type: OscillatorType;
      from: number;
      to: number;
      duration: number;
      volume: number;
      start: number;
    },
  ) {
    const { from, to, duration, type, volume, start } = options;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, from), start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, to),
      start + duration,
    );

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }
}
