import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { RoBoBirdExperience } from "@/components/game/RoBoBirdExperience";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

const title = "ROBÔ BIRD #BARUKTECH — Jogo online de voo";
const description =
  "Jogue o ROBÔ BIRD #BARUKTECH: um jogo de voo em Canvas 2D com sete cenários diurnos, trilha sonora procedural, difficulty progressiva e ranking global TOP 7. Jogue agora direto no navegador, no computador ou no celular.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "ROBÔ BIRD #BARUKTECH",
  keywords: [
    "ROBÔ BIRD",
    "ROBÔ BIRD #BARUKTECH",
    "jogo online",
    "jogo de navegador",
    "jogo BARUKTECH",
    "ranking global",
    "jogo de velocidade",
    "canvas 2D",
  ],
  category: "game",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "BARUK TECH",
    title,
    description,
    url: "/robo-bird",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RoboBirdPage() {
  return (
    <>
      <Header />
      <main id="conteudo" className="pt-[var(--header-h)]">
        <section className="relative overflow-hidden border-b border-line py-14 sm:py-20 lg:py-24">
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <div className="grid-backdrop absolute inset-0 opacity-50" />
            <div className="aurora -right-[14%] -top-[18%] h-[46rem] max-h-[720px] w-[46rem] max-w-[720px] bg-[radial-gradient(circle,rgba(121,0,255,0.24),transparent_64%)]" />
            <div className="aurora -left-[16%] top-[24%] h-[38rem] max-h-[620px] w-[38rem] max-w-[620px] bg-[radial-gradient(circle,rgba(0,207,255,0.14),transparent_68%)]" />
          </div>

          <div className="container-page relative">
            <Reveal>
              <SectionLabel index="01">Jogo online</SectionLabel>
              <h1 className="mt-7 max-w-4xl font-display text-[clamp(2rem,5.4vw,3.6rem)] font-medium leading-[1.02] tracking-[-0.04em] text-ink">
                O primeiro jogo da{" "}
                <span className="text-gradient">BARUKTECH</span> está no ar.
              </h1>
              <p className="mt-6 max-w-2xl text-pretty text-sm leading-7 text-muted sm:text-base sm:leading-8">
                Sete cenários diurnos construídos em Canvas 2D, física própria,
                trilha sonora procedural e um ranking global TOP 7 compartilhado
                por todos os jogadores. Sem instalação, sem cadastro: abra e
                jogue.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-10 sm:mt-14">
                <RoBoBirdExperience layout="split" />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
