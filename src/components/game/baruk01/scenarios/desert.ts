import type { Scenario } from "./types";
import {
  drawClouds,
  drawGround,
  drawHills,
  drawRidges,
  drawSky,
  drawSun,
  drawTechPylon,
  hash,
  mod,
} from "./shared";

/**
 * DESERTO DOURADO — dunas monumentais, areia iluminada pelo sol, montanhas
 * desérticas e estruturas tecnológicas.
 */
export const desertScenario: Scenario = {
  id: "desert",
  name: "Deserto dourado",
  threshold: 8,
  accent: "#ffb347",
  vignette: 0.28,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const duneTop = horizon - 150;

    drawSky(ctx, frame, [
      { offset: 0, color: "#3f8fd4" },
      { offset: 0.28, color: "#8dc6ea" },
      { offset: 0.62, color: "#f3d9a8" },
      { offset: 1, color: "#ffd79a" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.24,
      y: horizon * 0.26,
      radius: 30,
      core: "rgba(255,252,232,0.98)",
      glow: { r: 255, g: 196, b: 92 },
      glowAlpha: 0.42,
    });

    drawClouds(ctx, frame, {
      count: 4,
      parallax: 0.05,
      y: 0.13,
      spread: 0.08,
      color: "rgba(255,248,228,0.75)",
      alpha: 0.6,
    });

    // Cordilheira desértica.
    drawRidges(ctx, frame, {
      baseY: duneTop + 18,
      height: 168,
      parallax: 0.045,
      color: "#b9805a",
      step: 58,
      seed: 31,
    });

    drawRidges(ctx, frame, {
      baseY: duneTop + 44,
      height: 108,
      parallax: 0.08,
      color: "#c99763",
      step: 46,
      seed: 47,
    });

    // Dunas: três camadas de curvas suaves.
    const duneLayers = [
      { base: duneTop + 62, height: 62, parallax: 0.13, color: "#e3b073", seed: 5 },
      { base: duneTop + 92, height: 54, parallax: 0.2, color: "#d89c5c", seed: 15 },
      { base: horizon - 22, height: 46, parallax: 0.31, color: "#c9863f", seed: 25 },
    ];

    for (const layer of duneLayers) {
      drawHills(ctx, frame, {
        baseY: layer.base,
        height: layer.height,
        parallax: layer.parallax,
        color: layer.color,
        step: 170,
        seed: layer.seed,
      });
    }

    // Estruturas tech entre as dunas.
    const spacing = 300;
    const offset = mod(frame.distance * 0.17, spacing);
    for (let index = -1; index < width / spacing + 1; index += 1) {
      const seed = index * 6.3;
      const x = index * spacing - offset;
      const height = 118 + hash(seed) * 72;
      drawTechPylon(ctx, x, horizon - 34, height, 26, {
        body: "#8c6a4e",
        glow: "rgba(255,196,92,0.9)",
        beacon: true,
      });
    }

    // Areia (faixa de solo).
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#d9a256", "#a86f31"],
      detail: "rgba(255,236,190,0.3)",
      detailSpacing: 104,
    });

    // Cristais de energia fincando na areia.
    const crystalSpacing = 150;
    const crystalOffset = mod(frame.distance * 0.52, crystalSpacing);
    for (let index = -1; index < width / crystalSpacing + 1; index += 1) {
      const seed = index * 8.9;
      const x = index * crystalSpacing - crystalOffset + hash(seed) * 60;
      const height = 16 + hash(seed + 1) * 18;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#ffe3ab";
      ctx.beginPath();
      ctx.moveTo(x, frame.height - 2);
      ctx.lineTo(x + 4, frame.height - 2 - height);
      ctx.lineTo(x + 9, frame.height - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  },
};
