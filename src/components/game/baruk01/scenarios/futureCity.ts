import type { Scenario } from "./types";
import {
  drawClouds,
  drawFlyer,
  drawGround,
  drawHills,
  drawSky,
  drawSkyline,
  drawSun,
  hash,
  mod,
} from "./shared";

/**
 * CIDADE FUTURISTA — arranha-céus diurnos, arquitetura avançada e veículos
 * voadores decorativos.
 */
export const futureCityScenario: Scenario = {
  id: "future-city",
  name: "Cidade futurista",
  threshold: 24,
  accent: "#00cfff",
  vignette: 0.34,
  draw(frame) {
    const { ctx, width, horizon } = frame;

    drawSky(ctx, frame, [
      { offset: 0, color: "#2a6fd6" },
      { offset: 0.32, color: "#7bb6ec" },
      { offset: 0.7, color: "#cfe6f8" },
      { offset: 1, color: "#eaf4fb" },
    ]);

    drawSun(ctx, frame, {
      x: width * 0.16,
      y: horizon * 0.22,
      radius: 24,
      core: "rgba(255,255,255,0.92)",
      glow: { r: 180, g: 225, b: 255 },
      glowAlpha: 0.32,
    });

    drawClouds(ctx, frame, {
      count: 7,
      parallax: 0.06,
      y: 0.18,
      spread: 0.2,
      color: "rgba(255,255,255,0.88)",
      alpha: 0.75,
    });

    // Skyline distante (mais claro = mais longe).
    drawSkyline(ctx, frame, {
      baseY: horizon - 92,
      parallax: 0.035,
      color: "#8fb2cf",
      edge: "rgba(255,255,255,0.35)",
      spacing: 52,
      minHeight: 60,
      maxHeight: 190,
      seed: 17,
      windows: { color: "rgba(255,255,255,0.4)", density: 0.35 },
      antennas: true,
    });

    // Skyline principal.
    drawSkyline(ctx, frame, {
      baseY: horizon - 24,
      parallax: 0.1,
      color: "#41618c",
      edge: "rgba(0,207,255,0.55)",
      spacing: 62,
      minHeight: 70,
      maxHeight: 240,
      seed: 41,
      windows: { color: "rgba(180,240,255,0.55)", density: 0.45 },
      antennas: true,
    });

    // Blocos próximos.
    drawSkyline(ctx, frame, {
      baseY: horizon + 6,
      parallax: 0.2,
      color: "#22354f",
      edge: "rgba(0,207,255,0.75)",
      spacing: 88,
      minHeight: 56,
      maxHeight: 150,
      seed: 67,
      windows: { color: "rgba(120,220,255,0.5)", density: 0.4 },
    });

    drawHills(ctx, frame, {
      baseY: horizon + 10,
      height: 30,
      parallax: 0.28,
      color: "#1a2942",
      step: 160,
      seed: 91,
    });

    // Veículos voadores.
    const flyerSpacing = 300;
    const flyerOffset = mod(frame.distance * 0.5, flyerSpacing);
    for (let index = -1; index < width / flyerSpacing + 1; index += 1) {
      const seed = index * 19.1;
      const x = index * flyerSpacing - flyerOffset;
      const y = horizon * (0.2 + hash(seed) * 0.26);
      const bob = frame.reducedMotion ? 0 : Math.sin(frame.time * 1.6 + seed) * 4;
      drawFlyer(ctx, x, y + bob, 0.8 + hash(seed + 1) * 0.5, {
        body: "rgba(36,60,92,0.85)",
        glow: "rgba(0,207,255,0.9)",
      });
    }

    // Avenida.
    drawGround(ctx, frame, {
      top: horizon,
      bottom: frame.height,
      colors: ["#2c3f5c", "#141d2e"],
      detail: "rgba(0,207,255,0.35)",
      detailSpacing: 92,
    });
  },
};
