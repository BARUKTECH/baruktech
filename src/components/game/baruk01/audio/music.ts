import type { AudioGraph } from "./graph";

/**
 * Trilha sonora procedural do ROBO BIRD.
 *
 * Nada e carregado de arquivo: a musica e montada nota a nota pela Web
 * Audio API. O agendador usa a tecnica de "lookahead" (uma fila agenda o
 * que toca nos proximos 120 ms enquanto um `setInterval` de 25 ms acorda),
 * o que evita deriva de ritmo e picos de CPU.
 *
 * Cada cenario tem um humor proprio (escala, andamento, timbre) e a
 * intensidade sobe com a pontuacao, acompanhando a dificuldade.
 */

export type MusicMood = {
  /** Frequencia base da tonica, em Hz. */
  root: number;
  /** Escala em semitons a partir da tonica. */
  scale: number[];
  /** Progressao: indices da escala usados em cada compasso. */
  progression: number[];
  /** Andamento em BPM. */
  tempo: number;
  bassWave: OscillatorType;
  padWave: OscillatorType;
  arpWave: OscillatorType;
  /** Corte do filtro do pad, em Hz. */
  cutoff: number;
  /** Niveis relativos das camadas. */
  padLevel: number;
  arpLevel: number;
  bassLevel: number;
  /** Usa chimbal? */
  hat: boolean;
};

/** Um humor por cenario, na mesma ordem do catalogo de cenarios. */
export const MUSIC_MOODS: MusicMood[] = [
  // 0 · Praia tropical — maior pentatonica, arpejo leve.
  {
    root: 220,
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    progression: [0, 4, 3, 2],
    tempo: 124,
    bassWave: "sawtooth",
    padWave: "triangle",
    arpWave: "square",
    cutoff: 2200,
    padLevel: 0.16,
    arpLevel: 0.1,
    bassLevel: 0.26,
    hat: true,
  },
  // 1 · Deserto dourado — menor frigia, calor.
  {
    root: 146.83,
    scale: [0, 1, 3, 5, 7, 8, 10, 12],
    progression: [0, 3, 4, 2],
    tempo: 118,
    bassWave: "sawtooth",
    padWave: "sawtooth",
    arpWave: "triangle",
    cutoff: 1700,
    padLevel: 0.18,
    arpLevel: 0.09,
    bassLevel: 0.28,
    hat: false,
  },
  // 2 · Montanhas alpinas — menor de F# estavel, aberto.
  {
    root: 185,
    scale: [0, 2, 3, 5, 7, 8, 10, 12],
    progression: [0, 5, 3, 4],
    tempo: 112,
    bassWave: "triangle",
    padWave: "sine",
    arpWave: "triangle",
    cutoff: 2600,
    padLevel: 0.2,
    arpLevel: 0.08,
    bassLevel: 0.22,
    hat: false,
  },
  // 3 · Cidade futurista — menor de C, percussivo.
  {
    root: 196,
    scale: [0, 2, 3, 5, 7, 8, 10, 12],
    progression: [0, 4, 5, 3],
    tempo: 132,
    bassWave: "sawtooth",
    padWave: "sawtooth",
    arpWave: "square",
    cutoff: 3000,
    padLevel: 0.14,
    arpLevel: 0.12,
    bassLevel: 0.3,
    hat: true,
  },
  // 4 · Vale das cachoeiras — maior de G, fluido.
  {
    root: 196,
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    progression: [0, 3, 5, 4],
    tempo: 120,
    bassWave: "triangle",
    padWave: "triangle",
    arpWave: "sine",
    cutoff: 2400,
    padLevel: 0.2,
    arpLevel: 0.1,
    bassLevel: 0.24,
    hat: true,
  },
  // 5 · Regiao artica — menor de E, frio e lento.
  {
    root: 164.81,
    scale: [0, 2, 3, 5, 7, 8, 10, 12],
    progression: [0, 4, 2, 5],
    tempo: 108,
    bassWave: "triangle",
    padWave: "sine",
    arpWave: "sine",
    cutoff: 1500,
    padLevel: 0.22,
    arpLevel: 0.07,
    bassLevel: 0.2,
    hat: false,
  },
  // 6 · Montanhas e lagos — maior de D, contemplativo.
  {
    root: 146.83,
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    progression: [0, 5, 3, 4],
    tempo: 116,
    bassWave: "triangle",
    padWave: "triangle",
    arpWave: "sine",
    cutoff: 2100,
    padLevel: 0.21,
    arpLevel: 0.09,
    bassLevel: 0.23,
    hat: true,
  },
];

const STEPS_PER_BAR = 16;
const BARS_PER_PROGRESSION = 4;
const TOTAL_STEPS = STEPS_PER_BAR * BARS_PER_PROGRESSION;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12;

export class MusicEngine {
  private timer: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private moodIndex = 0;
  private intensity = 0;
  private running = false;

  constructor(private readonly graph: AudioGraph) {}

  get isRunning() {
    return this.running;
  }

  start() {
    const context = this.graph.ensureContext();
    if (!context || this.running) return;

    this.running = true;
    this.currentStep = 0;
    this.nextNoteTime = context.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), LOOKAHEAD_MS);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.running = false;
  }

  /** Troca o humor musical (usado na troca de cenario). */
  setMood(index: number) {
    const next = Math.max(0, Math.min(MUSIC_MOODS.length - 1, index));
    if (next === this.moodIndex) return;
    this.moodIndex = next;
    // Reinicia a progressao no inicio do novo cenario.
    this.currentStep = 0;
  }

  /** Intensidade de 0 a 1 (acompanha a pontuacao). */
  setIntensity(value: number) {
    this.intensity = Math.min(1, Math.max(0, value));
  }

  dispose() {
    this.stop();
  }

  private get mood(): MusicMood {
    return MUSIC_MOODS[this.moodIndex] ?? MUSIC_MOODS[0];
  }

  private get stepDuration(): number {
    const mood = this.mood;
    // A intensidade acelera levemente a batida, sem estourar o andamento.
    const tempo = mood.tempo * (1 + this.intensity * 0.08);
    return 60 / tempo / 4;
  }

  private tick() {
    const context = this.graph.getContext();
    const bus = this.graph.getMusicBus();
    if (!context || !bus || !this.running) return;

    if (context.state === "suspended") return;

    while (this.nextNoteTime < context.currentTime + SCHEDULE_AHEAD) {
      this.scheduleStep(this.currentStep, this.nextNoteTime, bus);
      this.nextNoteTime += this.stepDuration;
      this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
    }
  }

  private scheduleStep(step: number, time: number, bus: GainNode) {
    const mood = this.mood;
    const context = this.graph.getContext();
    if (!context) return;

    const stepInBar = step % STEPS_PER_BAR;
    const bar = Math.floor(step / STEPS_PER_BAR) % BARS_PER_PROGRESSION;

    const degree = mood.progression[bar % mood.progression.length] ?? 0;
    const chordRoot = mood.root + mood.scale[degree % mood.scale.length];
    const third = mood.root + mood.scale[(degree + 2) % mood.scale.length];
    const fifth = mood.root + mood.scale[(degree + 4) % mood.scale.length];
    const octave = mood.root * 2;

    const level = 0.6 + this.intensity * 0.4;

    // Pad: acorde sustentado no inicio de cada compasso.
    if (stepInBar === 0) {
      this.pad(context, bus, chordRoot, time, mood, mood.padLevel * level);
      this.pad(context, bus, third, time, mood, mood.padLevel * 0.8 * level);
      this.pad(context, bus, fifth, time, mood, mood.padLevel * 0.7 * level);
      this.kick(context, bus, time, mood.bassLevel * level * 0.9);
    }

    // Baixo: ritmo quebrado.
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      this.bass(
        context,
        bus,
        chordRoot / 2,
        time,
        mood,
        mood.bassLevel * level,
        stepInBar === 0 ? 0.34 : 0.2,
      );
    }

    // Arpejo: entra so com intensidade media ou alta.
    if (this.intensity > 0.22 && stepInBar % 2 === 0) {
      const sequence = [chordRoot, third, fifth, octave];
      const note = sequence[(stepInBar / 2) % sequence.length];
      this.arp(context, bus, note, time, mood, mood.arpLevel * level);
    }

    // Percussao leve.
    if (mood.hat && this.intensity > 0.45 && stepInBar % 4 === 2) {
      this.hat(context, bus, time, 0.05 * level);
    }
    if (this.intensity > 0.55 && stepInBar === 8) {
      this.kick(context, bus, time, mood.bassLevel * 0.7 * level);
    }
  }

  private pad(
    context: AudioContext,
    bus: GainNode,
    frequency: number,
    time: number,
    mood: MusicMood,
    volume: number,
  ) {
    const duration = this.stepDuration * STEPS_PER_BAR;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    oscillator.type = mood.padWave;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = (Math.random() * 2 - 1) * 6;

    filter.type = "lowpass";
    filter.frequency.value = mood.cutoff * (0.7 + this.intensity * 0.5);
    filter.Q.value = 0.7;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, volume), time + 0.35);
    gain.gain.setValueAtTime(Math.max(0.0002, volume), time + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.05);
  }

  private bass(
    context: AudioContext,
    bus: GainNode,
    frequency: number,
    time: number,
    mood: MusicMood,
    volume: number,
    duration: number,
  ) {
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    oscillator.type = mood.bassWave;
    oscillator.frequency.setValueAtTime(frequency, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(
      Math.min(1800, mood.cutoff * 0.6),
      time,
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(90, mood.cutoff * 0.16),
      time + duration,
    );
    filter.Q.value = 5;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.03);
  }

  private arp(
    context: AudioContext,
    bus: GainNode,
    frequency: number,
    time: number,
    mood: MusicMood,
    volume: number,
  ) {
    const duration = this.stepDuration * 1.6;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = mood.arpWave;
    oscillator.frequency.setValueAtTime(frequency, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  private kick(
    context: AudioContext,
    bus: GainNode,
    time: number,
    volume: number,
  ) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(132, time);
    oscillator.frequency.exponentialRampToValueAtTime(44, time + 0.12);

    gain.gain.setValueAtTime(Math.max(0.0002, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.start(time);
    oscillator.stop(time + 0.2);
  }

  private hat(
    context: AudioContext,
    bus: GainNode,
    time: number,
    volume: number,
  ) {
    const buffer = this.graph.getNoise("white");
    if (!buffer) return;

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 1.8;

    const filter = context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7200;

    const gain = context.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(time, Math.random() * 0.5);
    source.stop(time + 0.07);
  }
}
