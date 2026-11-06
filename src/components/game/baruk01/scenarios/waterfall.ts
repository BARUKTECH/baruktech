import type { Scenario } from "./types";
import {
  drawClouds,
  drawConifer,
  drawGrass,
  drawGround,
  drawHills,
  drawRidges,
  drawSky,
  drawSun,
  drawTechPylon,
  drawWater,
  drawWaterfall,
  hash,
  mod,
} from "./shared";

/**
 * VALE DAS CACHOEIRAS — vegetação exuberante, cachoeiras, rio e estruturas
 * futuristas integradas à natureza.
 */
export const waterfallScenario: Scenario = {
  id: "waterfall",
  name: "Vale das cachoeiras",
  threshold: 32,
  accent: "#38e08a",
  vignette: 0.28,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const riverTop = horizon - 96;

    drawSky(ctx, frame, [
      { offset: 0, color: "#1d7fc4" },
      { offset: 0.3, color: "#63b8e8" },
      { offset: 0.68, color: "#c3ecdc" },
      { offset: 1, color: "#e9f8ea" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.62,
      y: horizon * 0.18,
      radius: 24,
      core: "rgba(255,255,246,0.92)",
      glow: { r: 190, g: 255, b: 210 },
      glowAlpha: 0.3,
    });

    drawClouds(ctx, frame, {
      count: 5,
      parallax: 0.05,
      y: 0.14,
      spread: 0.12,
      color: "rgba(255,255,255,0.9)",
      alpha: 0.78,
    });

    // Montanhas do fundo.
    drawRidges(ctx, frame, {
      baseY: riverTop + 20,
      height: 150,
      parallax: 0.04,
      color: "#6fa3a8",
      step: 58,
      seed: 53,
    });

    drawHills(ctx, frame, {
      baseY: riverTop + 34,
      height: 96,
      parallax: 0.09,
      color: "#4a9c78",
      step: 150,
      seed: 79,
    });

    drawHills(ctx, frame, {
      baseY: riverTop + 62,
      height: 62,
      parallax: 0.13,
      color: "#2f7a56",
      step: 118,
      seed: 97,
    });

    // Rio.
    drawWater(ctx, frame, {
      topY: riverTop + 46,
      bottomY: horizon,
      parallax: 0.15,
      colors: ["#5ad3dd", "#1b7f9c"],
      waves: 14,
      sparkle: "rgba(235,255,250,0.85)",
    });

    // Cachoeiras descendo das encostas.
    const fallSpacing = 230;
    const fallOffset = mod(frame.distance * 0.18, fallSpacing);
    for (let index = -1; index < width / fallSpacing + 1; index += 1) {
      const seed = index * 21.7;
      const x = index * fallSpacing - fallOffset + hash(seed) * 70;
      const topY = riverTop - 66 - hash(seed + 1) * 54;
      const height = riverTop + 46 - topY;

      drawWaterfall(ctx, frame, {
        x,
        topY,
        width: 18 + hash(seed + 2) * 14,
        height,
        colors: ["rgba(244,255,253,0.95)", "rgba(198,244,238,0.72)"],
        mist: "rgba(240,255,250,0.92)",
      });
    }

    // Estruturas tech entre a vegetação.
    const pylonSpacing = 340;
    const pylonOffset = mod(frame.distance * 0.22, pylonSpacing);
    for (let index = -1; index < width / pylonSpacing + 1; index += 1) {
      const seed = index * 25.3;
      const x = index * pylonSpacing - pylonOffset;
      drawTechPylon(ctx, x, horizon - 4, 92 + hash(seed) * 54, 20, {
        body: "#1f5c48",
        glow: "rgba(56,224,138,0.9)",
        beacon: true,
      });
    }

    // Margem com vegetação.
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#2f7a4d", "#17432b"],
      detail: "rgba(140,220,170,0.28)",
      detailSpacing: 100,
    });

    // Árvores e mato na frente.
    const treeSpacing = 116;
    const treeOffset = mod(frame.distance * 0.5, treeSpacing);
    for (let index = -1; index < width / treeSpacing + 1; index += 1) {
      const seed = index * 29.9;
      const x = index * treeSpacing - treeOffset + hash(seed) * 52;
      const scale = 0.6 + hash(seed + 1) * 0.42;
      drawConifer(ctx, x, frame.height + 2, scale, { body: "#14402c" });

      const sway = frame.reducedMotion ? 0 : Math.sin(frame.time * 1.4 + seed) * 0.7;
      drawGrass(
        ctx,
        x + 34 * scale,
        frame.height + 1,
        0.9,
        "rgba(112,200,140,0.7)",
        sway,
      );
    }
  },
};
