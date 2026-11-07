# BARUK TECH

Site institucional e portfólio vivo da BARUK TECH — tecnologia, educação e
inovação em um único ecossistema digital.

O projeto inclui o **ROBÔ BIRD #BARUKTECH**, um jogo de voo em Canvas 2D
publicado em `/robo-bird`, com sete cenários diurnos, trilha sonora
procedural e ranking global TOP 7.

## Stack

- [Next.js 16](https://nextjs.org) (App Router) com [Vinext](https://vinext.dev)
- [React 19](https://react.dev)
- [TypeScript 5](https://typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Motion](https://motion.dev) para animações
- [Lucide](https://lucide.dev) para ícones
- [Playwright](https://playwright.dev) para QA visual e funcional local
- [Cloudflare Workers](https://workers.cloudflare.com) + D1 para publicação e ranking

## Requisitos

- Node.js 20.9 ou superior
- npm

## Como rodar

O ambiente oficial de desenvolvimento é o **Vinext** (é o mesmo runtime usado
na publicação, rodando sobre Vite e o runtime de Workers da Cloudflare):

```bash
npm install
npm run dev
```

Abra `http://localhost:3001`.

> No modo de desenvolvimento o Vite carrega os módulos sob demanda: os
> componentes de cliente (menu, jogo, ranking) podem levar **alguns segundos
> para responder** na primeira visita. Isso é normal e não acontece no build
> de produção.

Existe também o modo Next.js puro, útil para compatibilidade:

```bash
npm run dev:next   # http://localhost:3000
```

## Scripts

```bash
npm run dev         # servidor de desenvolvimento (Vinext, porta 3001)
npm run build       # build de produção (Vinext -> Cloudflare Build Output)
npm run start       # serve o build de produção
npm run lint        # ESLint
npm run typecheck   # TypeScript (tsc --noEmit)
npm run dev:next    # ambiente Next.js puro (porta 3000)
npm run build:next  # build Next.js puro
npm run deploy:vinext  # publica na Cloudflare Workers
```

## Estrutura

```text
src/
  app/         # layout, páginas (incluindo /robo-bird) e estilos globais
  components/
    game/      # ROBÔ BIRD: componentes, motor, cenários, áudio e ranking
    sections/  # seções do site institucional
    layout/    # cabeçalho e rodapé
    ui/        # componentes de interface
    visual/    # ilustrações SVG
  content/     # conteúdo e configuração central do site
  lib/
    ranking-client.ts  # cliente HTTP do ranking global
    server/ranking/    # API do ranking (rodas no Worker)
worker/
  index.ts     # entrada do Worker: trata /api/ranking* e delega o resto
migrations/    # migrações do banco D1
docs/          # documentação (ver docs/ranking.md)
```

## ROBÔ BIRD #BARUKTECH

Jogo de voo em Canvas 2D com física própria (sem engine externa).

- **Controles:** `Espaço`, `↑` ou `W` para subir; `P` para pausar; toque
  ou clique no celular.
- **Cenários:** sete ambientes diurnos que mudam conforme a pontuação
  (0, 8, 16, 24, 32, 42 e 54 pontos), com transição suave de 1,6 s.
- **Áudio:** trilha futurista procedural e efeitos sintetizados, com
  controle independente de música, efeitos e volume.
- **Ranking global TOP 7:** compartilhado por todos os jogadores.
- **Recorde pessoal:** continua salvo só neste navegador
  (`localStorage`, chave `baruk01:best`), de forma independente do ranking
  global.

A documentação completa do ranking (setup do D1, endpoints, proteções e
limitações) está em [`docs/ranking.md`](docs/ranking.md).

**Estado atual:** o banco D1 `baruktech-ranking`
(`d668bed8-8bb9-4d6f-b0c1-d9d6b392a4cd`) já existe e a migração
`0001_init.sql` já foi aplicada. O segredo `RANKING_TOKEN_SECRET` está
registrado. A versão que usa tudo isso **ainda não foi publicada** — até lá,
a API em produção responde `404` e o jogo funciona normalmente sem ranking.

Para preparar o ambiente local com o mesmo banco:

```bash
npx cf d1 migrations apply d668bed8-8bb9-4d6f-b0c1-d9d6b392a4cd \
  --local --persist-to .wrangler/state --dir migrations
```

## QA

Os scripts de verificação local ficam em `.qa/`, que não é versionado.

```bash
node .qa/robo-bird-engine.mjs            # motor, cenários e física (Node)
node .qa/robo-bird-browser.mjs            # interface, responsividade, teclado
node .qa/robo-bird-scenarios.mjs          # captura dos sete cenários
node .qa/robo-bird-audio.mjs              # contexto, trilha e controles de som
node .qa/robo-bird-ranking-api.mjs        # endpoints do ranking (D1 local)
node .qa/robo-bird-ranking-security.mjs   # HMAC, limites e segredos (Node)
node .qa/robo-bird-ranking-cleanup.mjs    # limpeza de registros (D1 local)
node .qa/robo-bird-ranking-ui.mjs         # integração ranking + interface
```

Os scripts de ranking precisam do servidor de desenvolvimento rodando e do
banco local já migrado (ver `docs/ranking.md`).

> O servidor de desenvolvimento aplica um limite de 30 envios por hora e por
> IP no ranking. Reiniciar `npm run dev` zera o contador.

## Publicação

O site é publicado como **Cloudflare Worker**, com Vinext/Vite e o
Cloudflare Build Output.

```bash
npm run build
npm run deploy:vinext
```

O ranking global exige um banco D1 e um segredo de assinatura — o passo a
passo está em [`docs/ranking.md`](docs/ranking.md). Sem essa configuração a
API responde `503` e **o jogo continua funcionando normalmente**, apenas
sem ranking global.
