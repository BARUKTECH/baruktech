import type { ScenarioFrame } from "./types";

/**
 * Primitivas de desenho compartilhadas pelos cenários.
 *
 * Tudo é procedural e determinístico: as formas usam um hash matemático em
 * vez de `Math.random`, então a paisagem é estável entre quadros e entre
 * recargas (nada "pisca" ou salta).
 */

/** Pseudo-aleatório determinístico no intervalo [0, 1). */
export const hash = (value: number) => {
  const x = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Restringe um valor ao intervalo [min, max]. */
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Módulo sempre positivo. */
export const mod = (value: number, total: number) => {
  if (total <= 0) return 0;
  return ((value % total) + total) % total;
};

export type SkyBand = { offset: number; color: string };

/** Céu em gradiente vertical. */
export const drawSky = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  bands: SkyBand[],
) => {
  const gradient = ctx.createLinearGradient(0, 0, 0, frame.horizon + 2);
  for (const band of bands) gradient.addColorStop(band.offset, band.color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, frame.width, frame.horizon + 2);
};

/** Sol ou lua com halo. */
export const drawSun = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    x: number;
    y: number;
    radius: number;
    /** Cor do disco, em CSS. */
    core: string;
    /** Cor do halo em canais RGB separados, para controlar a opacidade. */
    glow: { r: number; g: number; b: number };
    glowAlpha?: number;
  },
) => {
  const { x, y, radius, core, glow } = options;
  const glowAlpha = options.glowAlpha ?? 0.42;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 7);
  halo.addColorStop(
    0,
    `rgba(${glow.r}, ${glow.g}, ${glow.b}, ${glowAlpha})`,
  );
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius * 7, y - radius * 7, radius * 14, radius * 14);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.restore();
};

/** Nuvens macias em parallax. */
export const drawClouds = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    count: number;
    parallax: number;
    /** Fração da altura do horizonte onde ficam as nuvens. */
    y: number;
    /** Dispersão vertical em fração do horizonte. */
    spread?: number;
    color: string;
    alpha?: number;
    scale?: number;
  },
) => {
  const { count, parallax, y, color } = options;
  const spread = options.spread ?? 0.18;
  const alpha = options.alpha ?? 0.75;
  const scale = options.scale ?? 1;
  const span = frame.width + 460;

  ctx.save();
  for (let index = 0; index < count; index += 1) {
    const seed = index * 17.31;
    const puffWidth = (54 + hash(seed) * 86) * scale;
    const puffHeight = puffWidth * (0.26 + hash(seed + 1) * 0.16);
    const x =
      mod(
        hash(seed + 2) * span - frame.distance * parallax,
        span,
      ) - 230;
    const cloudY =
      frame.horizon * y + (hash(seed + 3) - 0.5) * spread * frame.horizon;
    const drift = frame.reducedMotion ? 0 : Math.sin(frame.time * 0.2 + seed) * 4;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(
      x + drift,
      cloudY,
      puffWidth,
      puffHeight,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      x + puffWidth * 0.36 + drift,
      cloudY - puffHeight * 0.42,
      puffWidth * 0.62,
      puffHeight * 0.74,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      x - puffWidth * 0.42 + drift,
      cloudY - puffHeight * 0.2,
      puffWidth * 0.5,
      puffHeight * 0.6,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
};

/** Serras com picos angulares. */
export const drawRidges = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    baseY: number;
    height: number;
    parallax: number;
    color: string;
    /** Cor opcional das capas de neve nos picos. */
    snow?: string;
    /** Espessura da faixa de neve sobre o topo da serra. */
    snowThickness?: number;
    step?: number;
    seed?: number;
  },
) => {
  const { baseY, height, parallax, color } = options;
  const step = options.step ?? 46;
  const seed = options.seed ?? 0;

  const peakAt = (index: number) =>
    baseY -
    height * (0.3 + hash(seed + index * 3.77) * 0.7) -
    height * 0.08 * hash(seed + index * 1.31);

  const valleyAt = (index: number) =>
    peakAt(index) +
    height * (0.16 + hash(seed + index * 1.73) * 0.14);

  const offset = mod(frame.distance * parallax, step);

  /** Acrescenta o perfil da serra ao caminho atual. `shift` desloca na vertical. */
  const addRidgePath = (shift: number) => {
    ctx.moveTo(-step, frame.horizon + 4 + shift);
    for (let x = -step - offset; x < frame.width + step; x += step) {
      const index = Math.round((x + offset) / step);
      ctx.lineTo(x + step * 0.5, peakAt(index) + shift);
      ctx.lineTo(x + step, valleyAt(index) + shift);
    }
    ctx.lineTo(frame.width + step, frame.horizon + 4 + shift);
    ctx.closePath();
  };

  ctx.save();

  ctx.beginPath();
  addRidgePath(0);
  ctx.fillStyle = color;
  ctx.fill();

  if (options.snow) {
    // A neve é a faixa entre o perfil da serra e o mesmo perfil deslocado
    // para baixo. O preenchimento "evenodd" restringe a pintura exatamente a
    // essa faixa, acompanhando o topo da silhueta.
    const thickness = options.snowThickness ?? Math.max(8, height * 0.13);
    ctx.beginPath();
    addRidgePath(0);
    addRidgePath(thickness);
    ctx.fillStyle = options.snow;
    ctx.fill("evenodd");
  }

  ctx.restore();
};

/** Colinas suaves em parallax. */
export const drawHills = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    baseY: number;
    height: number;
    parallax: number;
    color: string;
    step?: number;
    seed?: number;
  },
) => {
  const { baseY, height, parallax, color } = options;
  const step = options.step ?? 120;
  const seed = options.seed ?? 0;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-step, frame.horizon + 4);
  const offset = mod(frame.distance * parallax, step);
  for (let x = -step - offset; x < frame.width + step; x += step) {
    const index = Math.round((x + offset) / step);
    const top = baseY - height * (0.45 + hash(seed + index * 5.1) * 0.55);
    ctx.quadraticCurveTo(x + step / 2, top - height * 0.16, x + step, top);
  }
  ctx.lineTo(frame.width + step, frame.horizon + 4);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
};

/** Skyline de construções. */
export const drawSkyline = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    baseY: number;
    parallax: number;
    color: string;
    edge?: string;
    spacing?: number;
    minHeight?: number;
    maxHeight?: number;
    seed?: number;
    windows?: { color: string; density?: number };
    antennas?: boolean;
  },
) => {
  const { baseY, parallax, color } = options;
  const spacing = options.spacing ?? 58;
  const minHeight = options.minHeight ?? 40;
  const maxHeight = options.maxHeight ?? 180;
  const seed = options.seed ?? 0;
  const offset = mod(frame.distance * parallax, spacing);
  const windowColor = options.windows?.color;
  const density = options.windows?.density ?? 0.5;

  ctx.save();
  for (let x = -spacing - offset; x < frame.width + spacing; x += spacing) {
    const index = Math.round((x + offset) / spacing);
    const seedValue = seed + index * 4.13;
    const buildingWidth = spacing * (0.52 + hash(seedValue) * 0.36);
    const buildingHeight =
      minHeight + hash(seedValue + 1.7) * (maxHeight - minHeight);
    const top = baseY - buildingHeight;

    ctx.fillStyle = color;
    ctx.fillRect(x, top, buildingWidth, buildingHeight);

    if (options.edge) {
      ctx.fillStyle = options.edge;
      ctx.fillRect(x, top, buildingWidth, 1.4);
    }

    if (options.antennas && hash(seedValue + 2.9) > 0.62) {
      ctx.fillStyle = color;
      ctx.fillRect(x + buildingWidth * 0.5 - 1, top - 16, 2, 16);
    }

    if (windowColor && hash(seedValue + 3.3) > 1 - density) {
      ctx.fillStyle = windowColor;
      const columns = Math.max(1, Math.floor(buildingWidth / 13));
      const rows = Math.max(1, Math.floor(buildingHeight / 19));
      for (let column = 0; column < columns; column += 1) {
        for (let row = 0; row < rows; row += 1) {
          if (hash(seedValue + column * 7.1 + row * 2.3) > 0.62) {
            ctx.fillRect(
              x + 5 + column * 13,
              top + 9 + row * 19,
              5,
              7,
            );
          }
        }
      }
    }
  }
  ctx.restore();
};

/** Faixa de água com reflexos animados. */
export const drawWater = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    topY: number;
    bottomY: number;
    parallax: number;
    colors: [string, string];
    waves?: number;
    sparkle?: string;
  },
) => {
  const { topY, bottomY, parallax, colors } = options;
  const gradient = ctx.createLinearGradient(0, topY, 0, bottomY);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, topY, frame.width, bottomY - topY);

  const waves = options.waves ?? 16;
  const offset = frame.reducedMotion ? 0 : frame.time * 22;
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = options.sparkle ?? "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.2;
  for (let index = 0; index < waves; index += 1) {
    const seed = index * 9.13;
    const y = topY + 6 + ((index + 0.5) / waves) * (bottomY - topY - 10);
    const length = 26 + hash(seed) * 90;
    const x = mod(
      hash(seed + 1) * (frame.width + 200) - frame.distance * parallax + offset,
      frame.width + 200,
    ) - 100;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
    ctx.stroke();
  }
  ctx.restore();
};

/** Queda d'água com névoa na base. */
export const drawWaterfall = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    x: number;
    topY: number;
    width: number;
    height: number;
    colors: [string, string];
    mist?: string;
  },
) => {
  const { x, topY, width, height, colors } = options;
  const gradient = ctx.createLinearGradient(x, topY, x, topY + height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(x, topY, width, height);

  const streaks = Math.max(4, Math.floor(width / 7));
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.4;
  for (let index = 0; index < streaks; index += 1) {
    const seed = index * 5.71;
    const laneX = x + 2 + hash(seed) * (width - 4);
    const speed = 90 + hash(seed + 1) * 140;
    const offset = frame.reducedMotion ? 0 : (frame.time * speed) % height;
    ctx.beginPath();
    ctx.moveTo(laneX, topY + offset);
    ctx.lineTo(laneX, topY + offset + 16 + hash(seed + 2) * 22);
    ctx.stroke();
  }

  if (options.mist) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = options.mist;
    ctx.beginPath();
    ctx.ellipse(
      x + width / 2,
      topY + height,
      width * 1.7,
      width * 0.5,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
};

/** Palmeira estilizada. */
export const drawPalm = (
  ctx: ScenarioFrame["ctx"],
  x: number,
  baseY: number,
  scale: number,
  options: { trunk: string; frond: string; sway: number },
) => {
  const height = 66 * scale;
  const lean = options.sway;
  const topX = x + lean * height * 0.28;
  const topY = baseY - height;

  ctx.save();
  ctx.strokeStyle = options.trunk;
  ctx.lineWidth = 4.2 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + lean * height * 0.1, baseY - height * 0.55, topX, topY);
  ctx.stroke();

  const fronds = 6;
  ctx.fillStyle = options.frond;
  for (let index = 0; index < fronds; index += 1) {
    const angle = -Math.PI * 0.92 + (index / (fronds - 1)) * Math.PI * 1.06;
    const length = (34 + Math.sin(index * 1.7) * 9) * scale;
    const endX = topX + Math.cos(angle) * length;
    const endY = topY + Math.sin(angle) * length * 0.62 + 6 * scale;

    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * length * 0.55,
      topY + Math.sin(angle) * length * 0.42 - 8 * scale,
      endX,
      endY,
    );
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * length * 0.5,
      topY + Math.sin(angle) * length * 0.3 + 8 * scale,
      topX,
      topY,
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
};

/** Conífera estilizada. */
export const drawConifer = (
  ctx: ScenarioFrame["ctx"],
  x: number,
  baseY: number,
  scale: number,
  options: { body: string; snow?: string },
) => {
  const height = 78 * scale;
  const width = 34 * scale;

  ctx.save();
  ctx.fillStyle = options.body;
  ctx.beginPath();
  ctx.moveTo(x, baseY - height);
  for (let tier = 0; tier < 3; tier += 1) {
    const tierTop = baseY - height + (tier * height) / 3.2;
    const tierWidth = width * (0.5 + tier * 0.25);
    const tierBottom = tierTop + height / 2.6;
    ctx.lineTo(x + tierWidth * 0.5, tierBottom - height * 0.12);
    ctx.lineTo(x + tierWidth * 0.22, tierBottom - height * 0.12);
    ctx.lineTo(x + tierWidth * 0.66, tierBottom + height * 0.06);
  }
  ctx.lineTo(x + width * 0.12, baseY);
  ctx.lineTo(x - width * 0.12, baseY);
  ctx.closePath();
  ctx.fill();

  if (options.snow) {
    ctx.fillStyle = options.snow;
    for (let tier = 0; tier < 3; tier += 1) {
      const tierTop = baseY - height + (tier * height) / 3.2;
      const tierWidth = width * (0.5 + tier * 0.25);
      ctx.beginPath();
      ctx.moveTo(x, tierTop);
      ctx.lineTo(x + tierWidth * 0.42, tierTop + height * 0.16);
      ctx.lineTo(x + tierWidth * 0.18, tierTop + height * 0.16);
      ctx.lineTo(x, tierTop + height * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
};

/** Tufo de vegetação rasteira. */
export const drawGrass = (
  ctx: ScenarioFrame["ctx"],
  x: number,
  baseY: number,
  scale: number,
  color: string,
  sway: number,
) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8 * scale;
  ctx.lineCap = "round";
  for (let index = 0; index < 5; index += 1) {
    const offset = (index - 2) * 3.2 * scale;
    const height = (10 + Math.abs(Math.sin(index * 2.1)) * 12) * scale;
    ctx.beginPath();
    ctx.moveTo(x + offset, baseY);
    ctx.quadraticCurveTo(
      x + offset + sway * 3,
      baseY - height * 0.6,
      x + offset + sway * 7,
      baseY - height,
    );
    ctx.stroke();
  }
  ctx.restore();
};

/** Faixa de solo com gradiente e textura. */
export const drawGround = (
  ctx: ScenarioFrame["ctx"],
  frame: ScenarioFrame,
  options: {
    top: number;
    bottom: number;
    colors: [string, string];
    /** Cor das marcas/pegadas no solo. */
    detail?: string;
    detailSpacing?: number;
    detailOffset?: number;
  },
) => {
  const { top, bottom, colors } = options;
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, top, frame.width, bottom - top);

  if (options.detail) {
    const spacing = options.detailSpacing ?? 96;
    const offset = mod(frame.distance * 0.9, spacing);
    ctx.fillStyle = options.detail;
    for (let x = -spacing + offset; x < frame.width + spacing; x += spacing) {
      ctx.fillRect(x, top + (bottom - top) * 0.42, 26, 2);
    }
  }
  ctx.restore();
};

/** Estrutura futurista: torre esguia com cúpula de energia. */
export const drawTechPylon = (
  ctx: ScenarioFrame["ctx"],
  x: number,
  baseY: number,
  height: number,
  width: number,
  options: { body: string; glow: string; beacon?: boolean },
) => {
  const halfWidth = width / 2;
  const topY = baseY - height;
  const shaft = width * 0.42;

  ctx.save();

  // Base alargada.
  ctx.fillStyle = options.body;
  ctx.beginPath();
  ctx.moveTo(x - halfWidth, baseY);
  ctx.lineTo(x - shaft, baseY - height * 0.22);
  ctx.lineTo(x + shaft, baseY - height * 0.22);
  ctx.lineTo(x + halfWidth, baseY);
  ctx.closePath();
  ctx.fill();

  // Torre.
  ctx.fillRect(x - shaft * 0.72, topY, shaft * 1.44, height * 0.78);

  // Anéis de energia.
  ctx.strokeStyle = options.glow;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;
  for (let index = 1; index <= 4; index += 1) {
    const levelY = baseY - (height * 0.78 * index) / 5;
    ctx.beginPath();
    ctx.moveTo(x - shaft * 0.72, levelY);
    ctx.lineTo(x + shaft * 0.72, levelY);
    ctx.stroke();
  }

  // Cupula.
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(x - shaft * 0.72, topY);
  ctx.quadraticCurveTo(x, topY - height * 0.2, x + shaft * 0.72, topY);
  ctx.closePath();
  ctx.fillStyle = options.body;
  ctx.fill();
  ctx.strokeStyle = options.glow;
  ctx.stroke();

  if (options.beacon) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(x, topY - height * 0.08, 0, x, topY - height * 0.08, 12);
    halo.addColorStop(0, options.glow);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 12, topY - height * 0.08 - 12, 24, 24);
    ctx.restore();

    ctx.fillStyle = options.glow;
    ctx.beginPath();
    ctx.arc(x, topY - height * 0.08, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
};

/** Veículo voador decorativo. */
export const drawFlyer = (
  ctx: ScenarioFrame["ctx"],
  x: number,
  y: number,
  scale: number,
  options: { body: string; glow: string },
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = options.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * scale, 4.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-3 * scale, -9 * scale, 6 * scale, 10 * scale);

  ctx.fillStyle = options.glow;
  ctx.beginPath();
  ctx.ellipse(-13 * scale, 0, 4 * scale, 2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
