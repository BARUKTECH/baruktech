import type { Scenario } from "./types";
import {
  drawClouds,
  drawConifer,
  drawGround,
  drawRidges,
  drawSky,
  drawSun,
  hash,
  mod,
} from "./shared";

/**
 * MONTANHAS ALPINAS — picos elevados, neve e gelo, céu azul e pontes
 * futuristas suspensas entre os picos.
 */
export const alpineScenario: Scenario = {
  id: "alpine",
  name: "Montanhas alpinas",
  threshold: 16,
  accent: "#8fd8ff",
  vignette: 0.3,
  draw(frame) {
    const { ctx, width, horizon } = frame;
    const snowLine = horizon - 210;

    drawSky(ctx, frame, [
      { offset: 0, color: "#1b62c4" },
      { offset: 0.3, color: "#4f9fe6" },
      { offset: 0.66, color: "#a8d8f7" },
      { offset: 1, color: "#e4f4ff" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.7,
      y: horizon * 0.16,
      radius: 22,
      core: "rgba(255,255,255,0.95)",
      glow: { r: 200, g: 232, b: 255 },
      glowAlpha: 0.3,
    });

    drawClouds(ctx, frame, {
      count: 5,
      parallax: 0.07,
      y: 0.2,
      spread: 0.14,
      color: "rgba(255,255,255,0.95)",
      alpha: 0.9,
    });

    // Cadeias de montanhas com neve.
    drawRidges(ctx, frame, {
      baseY: snowLine + 96,
      height: 214,
      parallax: 0.04,
      color: "#7f9dc4",
      snow: "rgba(240,249,255,0.9)",
      step: 62,
      seed: 71,
    });

    drawRidges(ctx, frame, {
      baseY: snowLine + 150,
      height: 168,
      parallax: 0.075,
      color: "#5d7fa8",
      snow: "rgba(226,242,255,0.92)",
      step: 52,
      seed: 89,
    });

    drawRidges(ctx, frame, {
      baseY: horizon - 52,
      height: 116,
      parallax: 0.13,
      color: "#3f5f86",
      snow: "rgba(210,233,252,0.85)",
      step: 44,
      seed: 103,
    });

    // Ponte futurista entre os picos.
    const bridgeSpacing = 420;
    const bridgeOffset = mod(frame.distance * 0.16, bridgeSpacing);
    for (let index = -1; index < width / bridgeSpacing + 1; index += 1) {
      const seed = index * 11.3;
      const x = index * bridgeSpacing - bridgeOffset;
      const deckY = horizon - 128 - hash(seed) * 42;

      ctx.save();
      ctx.strokeStyle = "#dbe9f7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, deckY);
      ctx.quadraticCurveTo(x + 110, deckY + 26, x + 220, deckY);
      ctx.stroke();

      ctx.strokeStyle = "rgba(0,207,255,0.8)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, deckY - 9);
      ctx.quadraticCurveTo(x + 110, deckY + 16, x + 220, deckY - 9);
      ctx.stroke();

      ctx.strokeStyle = "rgba(219,233,247,0.5)";
      ctx.lineWidth = 1;
      for (let post = 0; post < 6; post += 1) {
        const t = post / 5;
        const px = x + t * 220;
        const py = deckY + 26 * (1 - Math.abs(t - 0.5) * 2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + 34);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Snowbanks.
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#f2f9ff", "#c2d9ec"],
      detail: "rgba(120,170,215,0.28)",
      detailSpacing: 110,
    });

    // Coníferas na neve.
    const treeSpacing = 128;
    const treeOffset = mod(frame.distance * 0.46, treeSpacing);
    for (let index = -1; index < width / treeSpacing + 1; index += 1) {
      const seed = index * 13.7;
      const x = index * treeSpacing - treeOffset + hash(seed) * 46;
      const scale = 0.62 + hash(seed + 1) * 0.36;
      drawConifer(ctx, x, frame.height + 2, scale, {
        body: "#1f4a3c",
        snow: "rgba(255,255,255,0.92)",
      });
    }
  },
};
