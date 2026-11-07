# Ranking global TOP 7 — ROBÔ BIRD #BARUKTECH

Este documento explica como o ranking global funciona, como configurar o
banco D1 na Cloudflare e quais são os limites reais da proteção contra
trapaças.

---

## 1. Como funciona

O ranking é uma lista com os **7 melhores resultados** de todas as partidas
já concluídas, compartilhada por todos os jogadores (celular ou computador).

```
Jogador termina a partida
        ↓
GET  /api/ranking/check?score=N   →  o servidor diz se entra no TOP 7
        ↓ (se entra)
POST /api/ranking/run             →  o servidor emite o ticket da partida
        ↓
Jogador informa o nome
        ↓
POST /api/ranking                  →  grava o resultado e devolve a lista
```

### Endpoints

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/ranking` | Lista os 7 melhores: posição, nome, pontuação e data. |
| `GET` | `/api/ranking/check?score=N` | Diz se a pontuação entra no TOP 7, a posição prevista e o corte atual. |
| `POST` | `/api/ranking/run` | Emite o **ticket de partida**: `runId`, `token` assinado e `issuedAt`. |
| `POST` | `/api/ranking` | Envia o resultado: `{ name, score, runId, token }`. Responde `201` com a lista atualizada. |

Respostas de erro:

| Código | Significado |
|---|---|
| `400` | Nome ou pontuação malformados. |
| `403` | Token inválido ou de outra partida. |
| `405` | Método não permitido. |
| `409` | Este resultado já foi enviado (reenvio). |
| `422` | Pontuação acima do limite plausível para o tempo de partida. |
| `429` | Limite de requisições atingido. |
| `503` | Ranking indisponível (banco não configurado ou **segredo ausente**). |

> **O jogo nunca depende do ranking.** Se qualquer chamada falhar, a partida
> continua normalmente e a interface mostra "Ranking indisponível".

---

## 2. Arquitetura

O Vinext **não** repassa o ambiente da Cloudflare para os handlers de API do
App Router (a chamada interna é `handlerFn(request, { params })`, sem
`context.cloudflare.env`). Por isso o projeto usa uma **entrada de Worker
personalizada**:

```
worker/index.ts
├── /api/ranking*  →  src/lib/server/ranking/routes.ts  (acesso direto ao `env`)
└── qualquer outro  →  vinext/server/fetch-handler      (o site continua igual)
```

Módulos do servidor:

| Arquivo | Responsabilidade |
|---|---|
| `worker/index.ts` | Entrada do Worker; roteia `/api/ranking*`. |
| `src/lib/server/ranking/routes.ts` | Endpoints HTTP, erros e limite de requisições. |
| `src/lib/server/ranking/db.ts` | Consultas D1, inserção atômica e poda do TOP 7. |
| `src/lib/server/ranking/tokens.ts` | Emissão e verificação de tokens HMAC-SHA256. |
| `src/lib/server/ranking/validate.ts` | Normalização de nome, plausibilidade de pontuação. |
| `src/lib/server/ranking/rate-limit.ts` | Limite de requisições por IP. |
| `migrations/0001_init.sql` | Schema do banco. |

---

## 3. Banco de dados (Cloudflare D1)

### Tabelas

- **`leaderboard`** — o TOP 7. Nunca passa de 7 linhas: a inserção e a poda
  acontecem na mesma transação.
- **`ranking_runs`** — registro das partidas. `used_at` preenchido significa
  "resultado já enviado" (não pode ser reenviado).

### Ordenação determinística

```sql
ORDER BY score DESC, created_at ASC, id ASC
```

Pontuação maior vem primeiro. **Em empate, quem registrou primeiro fica na
frente** — e o `id` desempata de forma 100% determinística.

### Envio simultâneo

Inserção, marcação da partida como usada e poda rodam no mesmo `batch` do
D1, que é transacional: ou tudo vale, ou nada. Dois jogadores enviando ao
mesmo tempo nunca produzem 8 ou 9 posições.

---

## 4. Configuração na Cloudflare

> Estes comandos **não** foram executados. Eles ficam prontos para quando você
> autorizar.

### 4.1 Autenticar (uma única vez)

```bash
npx cf auth login
```

### 4.2 Criar o banco

```bash
npx cf d1 create baruktech-ranking
```

O comando devolve um UUID (o `database_id`). **Copie esse UUID.**

### 4.3 Apontar o projeto para o banco

Edite `cloudflare.config.ts` e troque o placeholder pelo UUID real:

```ts
DB: bindings.d1({
  name: "baruktech-ranking",
  id: "SEU-UUID-AQUI",
}),
```

### 4.4 Aplicar as migrações

```bash
npx cf d1 migrations apply SEU-UUID-AQUI --dir migrations
```

### 4.5 Criar o segredo de assinatura

O segredo precisa ter **pelo menos 32 caracteres aleatórios**. Ele nunca deve
ser escrito em arquivo versionado nem enviado ao GitHub.

```bash
# gera um segredo de 48 bytes aleatorios
npx cf secret put RANKING_TOKEN_SECRET
```

> **Atenção ao comando usado.** O `wrangler secret put` tradicional cria uma
> nova versão do Worker **e publica**. Para preparar o segredo **sem
> publicar**, prefira:
>
> ```bash
> # grava/atualiza o segredo no script do Worker sem ativar uma versao
> npx cf workers secrets update RANKING_TOKEN_SECRET --name baruktech
> ```
>
> Verifique o comportamento exato com `npx cf workers secrets update --help`
> antes de executar. A ativação do segredo só deve acontecer junto com a
> publicação, depois da sua aprovação.

Sem esse segredo o Worker **não assina tokens em produção**: a API responde
`503` e o jogo continua funcionando, apenas sem ranking global.

### 4.6 Publicar

```bash
npm run build
npm run deploy:vinext
```

---

## 5. Limpeza automática (retenção de 30 dias)

A tabela `ranking_runs` cresce a cada partida iniciada. Ela é limpa por um
**Cron Trigger diário às 03:00 UTC** (00:00 em São Paulo).

```
worker/index.ts
└── scheduled()  →  src/lib/server/ranking/cleanup.ts
                     └── DELETE FROM ranking_runs WHERE issued_at < <corte>
```

Garantias da rotina:

- **A tabela `leaderboard` (os sete melhores) nunca é tocada.**
- O corte é sempre **mais antigo** que a vida máxima de um token
  (30 minutos). Portanto **nenhum token ainda válido é removido**.
- Partidas ainda não usadas (`used_at IS NULL`) dentro da retenção também
  são preservadas — elas são o que impede reenvio.
- O `DELETE` tem escopo restrito a `ranking_runs`; nenhuma outra tabela é
  alcançada.

Configuração do gatilho (em `cloudflare.config.ts`):

```ts
triggers: [triggers.scheduled({ schedule: "0 3 * * *" })],
```

Testar localmente (D1 local, sem afetar produção):

```bash
# dispara o handler scheduled() contra o Worker local
curl -X POST "http://localhost:3001/cdn-cgi/local/explorer/api/local/scheduled?worker=baruktech" \
  -H "Content-Type: application/json" \
  -d '{"cron":"0 3 * * *"}'
```

O script `.qa/robo-bird-ranking-cleanup.mjs` faz isso de forma automatizada,
com registros fictícios antigos e recentes.

---

## 6. Desenvolvimento local

O banco D1 local fica em `.wrangler/state` (configurado em `vite.config.ts`
com `persistState`). Para criar o schema local:

```bash
npx cf d1 migrations apply 00000000-0000-4000-8000-000000000000 --local --persist-to .wrangler/state --dir migrations
```

Para limpar o banco local:

```bash
npx cf d1 raw 00000000-0000-4000-8000-000000000000 --local --persist-to .wrangler/state --sql "DELETE FROM leaderboard; DELETE FROM ranking_runs;"
```

O servidor de desenvolvimento aplica um limite de **30 envios por hora e por
IP**. Reiniciar `npm run dev` zera o contador (ele vive na memória do
isolate).

---

## 7. Proteção contra trapaças - e seus limites

### O que é feito

1. **Token de partida assinado (HMAC-SHA256).** O servidor emite o token no
   início da partida. Só aceita envios com token válido.
2. **Verificação de plausibilidade pelo tempo de partida.** O jogo pontua no
   máximo `0,4 / 0,44 ≈ 0,91` portais por segundo (independente da
   resolução da tela). O servidor aceita **1 ponto por segundo + 2 de
   tolerância** — cerca de 10% acima do máximo teórico. Uma pontuação
   impossível é recusada com `422`.
3. **Vida máxima do token de 30 minutos.** O limite de plausibilidade cresce
   com o tempo decorrido, então uma janela longa daria espaço para um script
   "esperar" e enviar uma pontuação maior. Com 30 minutos (bem acima de
   qualquer partida real), esse recurso fica fechado.
4. **Teto absoluto de pontuação (1000).** Mesmo o token mais antigo não
   passa disso.
5. **O segredo de desenvolvimento nunca é usado em produção.** O segredo
   público de desenvolvimento está no código-fonte; `resolveSecret` só o
   aceita quando a requisição vem de `localhost`. Sem um
   `RANKING_TOKEN_SECRET` válido, a API responde `503` — nunca assina tokens
   com o valor de desenvolvimento.
6. **Impedimento de reenvio.** Cada partida só pode ser enviada uma vez
   (`ranking_runs.used_at` e o `UNIQUE` de `leaderboard.run_id`).
7. **Limite de requisições por IP.** O endereço vem de `CF-Connecting-IP`
   (definido pela plataforma, não forjável). O `X-Forwarded-For` só é
   considerado em requisições locais.
8. **Validação de nome no servidor**, com lista de caracteres permitidos.
9. **Nenhum dado pessoal desnecessário.** O IP nunca é gravado em texto
   claro: só um hash com sal, usado exclusivamente para limite de abuso.

### O que **não** é possível garantir

> **Nenhuma proteção é absoluta contra trapaça em um jogo que roda no
> navegador do jogador.**

Quem controla o próprio navegador pode alterar o código do jogo, chamar o
`POST /api/ranking` diretamente, esperar o tempo necessário e enviar uma
pontuação plausível — porém maior do que a que realmente fez.

As proteções acima **elevam o custo da trapaça e reduzem o espaço para
manobras**, mas não a eliminam. Um ranking global competitivo precisa estar
ciente disso.

### Dados pessoais e LGPD

| Dado | Onde fica | Por quê |
|---|---|---|
| Nome escolhido | `leaderboard.name` | É público por natureza do ranking. |
| Pontuação e data | `leaderboard` | Compõem o ranking. |
| Hash do IP com sal | `ranking_runs.ip_hash` | Apenas limite de abuso. O IP em claro nunca é gravado. |
| Identificador da partida | `ranking_runs.run_id` | Auditoria e anti-reenvio. Não identifica a pessoa. |

**Retenção:** 30 dias, aplicada automaticamente pelo Cron Trigger (seção 5).
O IP com sal é o único dado que cresce sem parar. O TOP 7 em `leaderboard` não
tem retenção — ele é a funcionalidade.

Para remover os dados de uma partida:

```sql
DELETE FROM ranking_runs WHERE run_id = 'ID-DA-PARTIDA';
```

Se o jogador quiser apagar a própria pontuação do ranking:

```sql
DELETE FROM leaderboard WHERE name = 'NOME' AND score = 'PONTUACAO';
```

---

## 8. Checklist de publicação

- [ ] `npx cf auth login` feito
- [ ] `npx cf d1 create baruktech-ranking` executado
- [ ] UUID real colocado em `cloudflare.config.ts`
- [ ] `npx cf d1 migrations apply <uuid> --dir migrations` executado
- [ ] `npx cf secret put RANKING_TOKEN_SECRET` criado
- [ ] `npm run build` sem erros
- [ ] `npm run deploy:vinext` executado
- [ ] `GET /api/ranking` responde `200` em produção
