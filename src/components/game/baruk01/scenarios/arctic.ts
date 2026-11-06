import type { Scenario } from "./types";
import {
  drawClouds,
  drawGround,
  drawRidges,
  drawSky,
  drawSun,
  drawWater,
  hash,
  mod,
} from "./shared";

/**
 * REGIÃO ÁRTICA — montanhas de gelo, paisagens nevadas, lagos congelados e
 * céu luminoso.
 */
export const arcticScenario: Scenario = {
  id: "arctic",
  name: "Região ártica",
  threshold: 42,
  accent: "#a8e8ff",
  vignette: 0.3,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const lakeTop = horizon - 118;

    drawSky(ctx, frame, [
      { offset: 0, color: "#5fa8e8" },
      { offset: 0.26, color: "#9fd0f2" },
      { offset: 0.62, color: "#dcefff" },
      { offset: 1, color: "#f4fbff" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.34,
      y: horizon * 0.14,
      radius: 20,
      core: "rgba(255,255,255,0.96)",
      glow: { r: 200, g: 238, b: 255 },
      glowAlpha: 0.34,
    });

    drawClouds(ctx, frame, {
      count: 6,
      parallax: 0.05,
      y: 0.15,
      spread: 0.16,
      color: "rgba(255,255,255,0.92)",
      alpha: 0.82,
    });

    // Geleiras.
    drawRidges(ctx, frame, {
      baseY: lakeTop + 40,
      height: 196,
      parallax: 0.035,
      color: "#7fa6c6",
      snow: "rgba(255,255,255,0.96)",
      snowThickness: 22,
      step: 66,
      seed: 131,
    });

    drawRidges(ctx, frame, {
      baseY: lakeTop + 78,
      height: 142,
      parallax: 0.065,
      color: "#5a86ab",
      snow: "rgba(248,253,255,0.96)",
      snowThickness: 18,
      step: 54,
      seed: 149,
    });

    // Lago congelado com fissuras.
    drawWater(ctx, frame, {
      topY: lakeTop + 62,
      bottomY: horizon,
      parallax: 0.12,
      colors: ["#b6ddf2", "#7fb2d4"],
      waves: 10,
      sparkle: "rgba(255,255,255,0.95)",
    });

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 1.5;
    for (let index = 0; index < 14; index += 1) {
      const seed = index * 9.7;
      const y = lakeTop + 74 + hash(seed) * (horizon - lakeTop - 84);
      const x = mod(hash(seed + 1) * width - frame.distance * 0.12, width + 160) - 80;
      const length = 40 + hash(seed + 2) * 90;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length, y + (hash(seed + 3) - 0.5) * 8);
      ctx.stroke();
    }
    ctx.restore();

    // Neve (faixa de solo).
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#f4fbff", "#b9d5e9"],
      detail: "rgba(120,170,210,0.35)",
      detailSpacing: 108,
    });

    // Blocos de gelo em primeiro plano.
    const iceSpacing = 168;
    const iceOffset = mod(frame.distance * 0.48, iceSpacing);
    for (let index = -1; index < width / iceSpacing + 1; index += 1) {
      const seed = index * 15.7;
      const x = index * iceSpacing - iceOffset + hash(seed) * 60;
      const size = 22 + hash(seed + 1) * 30;
      ctx.save();
      ctx.fillStyle = "rgba(198,228,247,0.95)";
      ctx.beginPath();
      ctx.moveTo(x, frame.height);
      ctx.lineTo(x + size * 0.28, frame.height - size);
      ctx.lineTo(x + size * 0.72, frame.height - size * 0.72);
      ctx.lineTo(x + size, frame.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(96,160,205,0.95)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  },
};
