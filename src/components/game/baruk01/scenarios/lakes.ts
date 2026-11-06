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
  drawWater,
  hash,
  mod,
} from "./shared";

/**
 * MONTANHAS E LAGOS — paisagem natural de montanhas verdes, lago espelhado,
 * ilhas arborizadas e céu de fim de tarde.
 */
export const lakesScenario: Scenario = {
  id: "lakes",
  name: "Montanhas e lagos",
  threshold: 54,
  accent: "#7ef0d0",
  vignette: 0.28,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const lakeTop = horizon - 136;

    drawSky(ctx, frame, [
      { offset: 0, color: "#2b5fa8" },
      { offset: 0.28, color: "#6f9ed6" },
      { offset: 0.62, color: "#bcd9e8" },
      { offset: 1, color: "#ffe9c4" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.5,
      y: horizon * 0.22,
      radius: 28,
      core: "rgba(255,250,226,0.95)",
      glow: { r: 255, g: 214, b: 150 },
      glowAlpha: 0.36,
    });

    drawClouds(ctx, frame, {
      count: 6,
      parallax: 0.055,
      y: 0.17,
      spread: 0.15,
      color: "rgba(255,255,255,0.88)",
      alpha: 0.78,
    });

    // Montanhas distantes.
    drawRidges(ctx, frame, {
      baseY: lakeTop + 18,
      height: 176,
      parallax: 0.035,
      color: "#7d9ab5",
      step: 64,
      seed: 181,
    });

    drawRidges(ctx, frame, {
      baseY: lakeTop + 52,
      height: 128,
      parallax: 0.065,
      color: "#4f7a8c",
      step: 52,
      seed: 199,
    });

    // Encosta arborizada.
    drawHills(ctx, frame, {
      baseY: lakeTop + 74,
      height: 74,
      parallax: 0.1,
      color: "#2f6b52",
      step: 160,
      seed: 211,
    });

    // Lago espelhado.
    drawWater(ctx, frame, {
      topY: lakeTop + 58,
      bottomY: horizon,
      parallax: 0.13,
      colors: ["#2f8fa8", "#144a66"],
      waves: 16,
      sparkle: "rgba(255,240,205,0.85)",
    });

    // Ilhas arborizadas no lago.
    const islandSpacing = 260;
    const islandOffset = mod(frame.distance * 0.11, islandSpacing);
    for (let index = -1; index < width / islandSpacing + 1; index += 1) {
      const seed = index * 27.5;
      const x = index * islandSpacing - islandOffset;
      const islandY = lakeTop + 92 + hash(seed) * 22;

      ctx.save();
      ctx.fillStyle = "#24523f";
      ctx.beginPath();
      ctx.ellipse(x, islandY, 44, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const treeCount = 2 + Math.floor(hash(seed + 1) * 3);
      for (let tree = 0; tree < treeCount; tree += 1) {
        const treeSeed = seed + tree * 3.3;
        drawConifer(
          ctx,
          x + (tree - treeCount / 2) * 16 + hash(treeSeed) * 8,
          islandY - 2,
          0.34 + hash(treeSeed + 1) * 0.22,
          { body: "#1b4234" },
        );
      }
    }

    // Margem.
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#3c7a4e", "#1d452e"],
      detail: "rgba(180,225,180,0.25)",
      detailSpacing: 106,
    });

    // Árvores e capim na margem.
    const treeSpacing = 122;
    const treeOffset = mod(frame.distance * 0.44, treeSpacing);
    for (let index = -1; index < width / treeSpacing + 1; index += 1) {
      const seed = index * 31.1;
      const x = index * treeSpacing - treeOffset + hash(seed) * 54;
      const scale = 0.66 + hash(seed + 1) * 0.44;
      drawConifer(ctx, x, frame.height + 2, scale, { body: "#14382a" });

      const sway = frame.reducedMotion ? 0 : Math.sin(frame.time * 1.3 + seed) * 0.8;
      drawGrass(
        ctx,
        x + 32 * scale,
        frame.height + 1,
        0.95,
        "rgba(130,205,150,0.72)",
        sway,
      );
    }
  },
};
