export type ProjectStatus = "Conceito" | "Em desenvolvimento";

export type Project = {
  slug: string;
  index: string;
  name: string;
  kind: string;
  year: string;
  status: ProjectStatus;
  summary: string;
  description: string;
  tags: readonly string[];
  tone: "violet" | "blue" | "cyan";
  visual: "system" | "learning" | "unit";
  href?: string;
};

/**
 * Projetos autorais. Nada aqui representa um cliente, prêmio ou resultado
 * externo. Estudos conceituais são identificados como "Conceito".
 */
export const featuredProjects: readonly Project[] = [
  {
    slug: "nucleo",
    index: "01",
    name: "Núcleo",
    kind: "Sistema de design",
    year: "2026",
    status: "Conceito",
    summary:
      "Uma base visual e técnica para produtos que precisam parecer simples por dentro e por fora.",
    description:
      "Tokens, componentes e regras de composição desenhados para reduzir decisões repetidas e manter consistência em escala.",
    tags: ["Design system", "Tokens", "Acessibilidade"],
    tone: "violet",
    visual: "system",
  },
  {
    slug: "sinapse",
    index: "02",
    name: "Sinapse",
    kind: "Produto educacional",
    year: "2026",
    status: "Conceito",
    summary:
      "Uma ponte entre matemática e código, feita para quem aprende construindo.",
    description:
      "Trilhas curtas, exercícios visuais e feedback imediato para transformar conceitos abstratos em ferramentas concretas.",
    tags: ["Educação", "Interface", "Conteúdo"],
    tone: "blue",
    visual: "learning",
  },
  {
    slug: "robo-bird",
    index: "03",
    name: "ROBÔ BIRD #BARUKTECH",
    kind: "Jogo online",
    year: "2026",
    status: "Em desenvolvimento",
    summary:
      "O primeiro personagem do laboratório e o primeiro jogo publicado aqui.",
    description:
      "Um voo em Canvas 2D por sete cenários diurnos, com controles de teclado e toque, trilha sonora procedural, dificuldade progressiva e ranking global TOP 7.",
    tags: ["Canvas 2D", "Web Audio", "Ranking global"],
    tone: "cyan",
    visual: "unit",
    href: "/robo-bird",
  },
];
