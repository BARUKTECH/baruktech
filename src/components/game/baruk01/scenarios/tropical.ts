import type { Scenario } from "./types";
import {
  drawClouds,
  drawGround,
  drawHills,
  drawPalm,
  drawRidges,
  drawSky,
  drawSun,
  drawTechPylon,
  drawWater,
  hash,
  mod,
} from "./shared";

/**
 * ILHA TROPICAL — mar azul, palmeiras, montanhas ao fundo e arquitetura
 * futurista integrada à praia.
 */
export const tropicalScenario: Scenario = {
  id: "tropical",
  name: "Praia tropical",
  threshold: 0,
  accent: "#00cfff",
  vignette: 0.26,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const seaTop = horizon - 128;

    // Céu tropical.
    drawSky(ctx, frame, [
      { offset: 0, color: "#1f8fe0" },
      { offset: 0.34, color: "#69c8f5" },
      { offset: 0.68, color: "#bfe9fb" },
      { offset: 1, color: "#ffeccb" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.78,
      y: horizon * 0.2,
      radius: 26,
      core: "rgba(255,250,225,0.95)",
      glow: { r: 255, g: 226, b: 150 },
      glowAlpha: 0.36,
    });

    drawClouds(ctx, frame, {
      count: 6,
      parallax: 0.06,
      y: 0.16,
      spread: 0.12,
      color: "rgba(255,255,255,0.9)",
      alpha: 0.85,
      scale: 1.1,
    });

    // Ilhas distantes.
    drawRidges(ctx, frame, {
      baseY: seaTop + 6,
      height: 132,
      parallax: 0.05,
      color: "#6aa9c9",
      step: 52,
      seed: 11,
    });

    drawHills(ctx, frame, {
      baseY: seaTop + 30,
      height: 62,
      parallax: 0.11,
      color: "#4f97b4",
      step: 140,
      seed: 23,
    });

    // Mar.
    drawWater(ctx, frame, {
      topY: seaTop + 26,
      bottomY: horizon,
      parallax: 0.16,
      colors: ["#1c93d6", "#0a5fa8"],
      waves: 18,
      sparkle: "rgba(220,245,255,0.9)",
    });

    // Arquitetura futurista sobre a água.
    const pylonSpacing = 260;
    const pylonOffset = mod(frame.distance * 0.14, pylonSpacing);
    for (let index = -1; index < width / pylonSpacing + 1; index += 1) {
      const x = index * pylonSpacing - pylonOffset;
      const seed = index * 5.7;
      drawTechPylon(ctx, x, horizon - 2, 96 + hash(seed) * 74, 24, {
        body: "#e8f6ff",
        glow: "rgba(0,207,255,0.85)",
        beacon: true,
      });
    }

    // Areia (faixa de solo do jogo).
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#f4dcae", "#d8b57d"],
      detail: "rgba(255,255,255,0.35)",
      detailSpacing: 118,
    });

    // Palmeiras em primeiro plano.
    const palmSpacing = 210;
    const palmOffset = mod(frame.distance * 0.62, palmSpacing);
    for (let index = -1; index < width / palmSpacing + 1; index += 1) {
      const seed = index * 9.3;
      const x = index * palmSpacing - palmOffset + hash(seed) * 70;
      const scale = 0.78 + hash(seed + 1) * 0.5;
      const sway = frame.reducedMotion ? 0 : Math.sin(frame.time * 1.1 + seed) * 0.09;
      drawPalm(ctx, x, frame.height + 4, scale, {
        trunk: "#8a5a34",
        frond: "#1f7a4a",
        sway,
      });
    }
  },
};
