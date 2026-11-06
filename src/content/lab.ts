export const labExperiment = {
  code: "ROBÔ BIRD",
  name: "#BARUKTECH",
  stage: "Fase 05 / jogo online",
  status: "Jogo online",
  summary:
    "Um robô de armadura grafite, detalhes em violeta e azul e um visor feito para ler o campo. O primeiro jogo da BARUKTECH já voa por sete cenários diurnos: Canvas 2D, física própria, trilha sonora procedural e dificuldade que cresce a cada comporta — sem engine pesada, sem atalhos.",
  specs: [
    { label: "Unidade", value: "ROBÔ BIRD" },
    { label: "Classe", value: "Jogo online" },
    { label: "Controles", value: "Teclado + toque" },
    { label: "Recorde", value: "Local + TOP 7 global" },
    { label: "Áudio", value: "Música + efeitos" },
    { label: "Motor", value: "Canvas 2D" },
  ],
  systems: [
    "Física própria, sem engine externa",
    "Sete cenários diurnos com parallax",
    "Dificuldade progressiva por sessão",
    "Ranking global TOP 7 compartilhado",
    "Interface responsiva e acessível",
  ],
  hud: [
    { label: "Visor", value: "Sincronizado" },
    { label: "Armadura", value: "Grafite / liga V-01" },
    { label: "Sinal", value: "Estável" },
  ],
} as const;

export type LabSpec = (typeof labExperiment.specs)[number];
