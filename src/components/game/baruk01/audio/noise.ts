/**
 * Buffers de ruido reutilizaveis.
 *
 * Os buffers sao gerados uma vez por contexto e reaproveitados por todos os
 * efeitos. Isso evita alocar memoria a cada evento (ruido de impacto,
 * chiado, vento) e mantem o custo de CPU previsivel.
 */

export type NoiseKind = "white" | "soft";

export class NoiseFactory {
  private buffers = new Map<NoiseKind, AudioBuffer>();

  constructor(private readonly context: AudioContext) {}

  get(kind: NoiseKind = "white"): AudioBuffer {
    const cached = this.buffers.get(kind);
    if (cached) return cached;

    const duration = kind === "white" ? 1 : 2;
    const frameCount = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, frameCount, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === "white") {
      for (let index = 0; index < frameCount; index += 1) {
        data[index] = Math.random() * 2 - 1;
      }
    } else {
      // Ruido rosa aproximado (filtro de Voss simplificado): soa mais natural
      // em ambientes do que ruido branco puro.
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let index = 0; index < frameCount; index += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099;
        b1 = 0.963 * b1 + white * 0.2965;
        b2 = 0.57 * b2 + white * 1.0526;
        data[index] = (b0 + b1 + b2 + white * 0.1848) * 0.28;
      }
    }

    this.buffers.set(kind, buffer);
    return buffer;
  }

  dispose() {
    this.buffers.clear();
  }
}
