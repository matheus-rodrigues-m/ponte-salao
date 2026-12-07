# PROMPTS.md — Roteiro de construção com o Claude Code

> Um prompt por fase. Cole cada um no Claude Code, **um de cada vez**, na ordem. Cada fase termina num **marco testável**: só passe para a próxima quando o marco funcionar.
>
> **Como usar cada fase:**
> 1. Ative o modo de planejamento (Shift+Tab até aparecer "plan mode") e cole o prompt.
> 2. Leia o plano, ajuste se quiser e aprove.
> 3. Teste o marco.
> 4. Faça commit e push. A partir da Fase 1, a Vercel publica sozinha.
> 5. Use `/clear` antes da próxima fase para começar com o contexto limpo. O `CLAUDE.md` é recarregado automaticamente.
>
> **Ordem de corte, se o tempo apertar:** força do sinal (teste z) → página `/restaurante/clientes` → custo por visita a mais → regenerar convite por grupo → página do restaurante no lado do cliente.
> **Nunca corta:** segmento, sorteio, convites com IA e modelo de reserva, check-in, resultado convidado contra comparação.

---

## Antes de começar (você, fora do Claude Code)

1. **Supabase:** crie o projeto e anote a *Project URL* e a chave secreta (*secret* / *service_role*), em Project Settings → API.
2. **Gemini:** tenha a `GEMINI_API_KEY` em mãos.
3. **GitHub:** crie o repositório vazio (sem README nem .gitignore).
4. **Vercel:** crie a conta ligada ao GitHub. O projeto é importado na Fase 1.
5. Abra a pasta `ponte-salao` no VS Code e inicie o Claude Code.
6. (Opcional) No Claude Code, digite `/plugin`, procure por `frontend-design` e instale, se estiver disponível.

---

## Fase 0 — Setup do projeto

**Marco:** `npm run dev` abre uma página com DM Sans, a faixa de protótipo e as cores do `DESIGN.md`.

```text
Leia CLAUDE.md, SPEC.md (§9) e DESIGN.md (Apêndice e §3).

Tarefa: criar a base do projeto.
0. Mova _setup/comer-fora-ui/ para .claude/skills/comer-fora-ui/ (crie as pastas). Guarde _setup/brand/ para o passo 4. Confirme que a skill comer-fora-ui aparece entre as suas skills disponíveis.
1. Gere um app Next.js (App Router, TypeScript, Tailwind, ESLint, sem pasta src, alias @/*) numa subpasta temporária _scaffold, porque a raiz já tem arquivos. Mova tudo para a raiz, incluindo os arquivos ocultos, sem sobrescrever CLAUDE.md, DESIGN.md, SPEC.md, PROMPTS.md e .claude/. Apague _scaffold.
2. Instale: @supabase/supabase-js, @google/genai, zod, lucide-react, server-only; e, como dependências de desenvolvimento, vitest e tsx.
3. Configure app/globals.css com o bloco @theme do Apêndice do DESIGN.md e as fontes DM Sans e Barlow Condensed via next/font/google no layout raiz (variáveis --font-dm-sans e --font-barlow-condensed). Use lang="pt-BR".
4. Mova _setup/brand/ para public/brand/ e apague _setup/. Leia o DESIGN.md §1.1. Crie o componente BrandLogo (variant logo|symbol, tone red|white|current, mínimo de 28px, área de respiro, alt "iFood") e use ifood-symbol-red.svg como app/icon.svg (favicon). Crie o componente PrototypeRibbon (DESIGN.md §4.1) com o seletor Restaurante | Cliente e coloque-o no layout raiz.
5. Crie .env.example com SUPABASE_URL, SUPABASE_SECRET_KEY, GEMINI_API_KEY e GEMINI_MODEL, sem valores. Confirme que .gitignore ignora .env*.local.
6. Página / provisória com o BrandLogo vermelho, o título e os dois botões ("Sou o restaurante", "Sou o cliente").
7. Adicione o script "test": "vitest run" ao package.json.

Não implemente funcionalidades do produto ainda. No fim, rode build e lint e me diga como testar.
```

Depois: crie `.env.local` com os valores reais, faça o commit inicial e o push.

---

## Fase 1 — Banco, seed e deploy

**Marco:** o link da Vercel abre; `/restaurante/clientes` lista os 300 clientes fictícios vindos do Supabase.

```text
Leia SPEC.md §4, §8 e §9, e o CLAUDE.md.

Tarefa: persistência e dados de demonstração.
1. Escreva supabase/schema.sql com todas as tabelas do SPEC §4: tipos, chaves, únicos, índices úteis, check constraints para os enums e RLS ligado sem políticas públicas. Eu vou rodar esse arquivo no SQL Editor do Supabase; me avise quando estiver pronto.
2. Crie lib/supabase/server.ts: um cliente só de servidor (import "server-only") usando SUPABASE_URL e SUPABASE_SECRET_KEY.
3. Crie lib/random.ts com um gerador pseudoaleatório com semente (ex.: mulberry32) e testes.
4. Escreva scripts/seed.ts, idempotente, com semente fixa, seguindo exatamente o SPEC §8: restaurante, cardápio, 300 clientes, pedidos e a campanha anterior encerrada (atribuições, modelos, convites e visitas simuladas). Rode com: npx tsx --env-file=.env.local scripts/seed.ts
5. Crie /restaurante/clientes: tabela simples dos clientes (DataTable do DESIGN.md), ainda sem filtros, com estados de carregando, vazio e erro.

No fim, me passe o passo a passo para: rodar o schema, rodar o seed, importar o repositório na Vercel e configurar as 4 variáveis de ambiente lá.
```

---

## Fase 2 — Painel e criação de campanha

**Marco:** criar uma campanha com segmento de 50 ou mais clientes, ver o 80/20 e recarregar sem que o sorteio mude.

```text
Leia SPEC.md §3, §5 (R1–R7, R19, R20), DESIGN.md §4.3 e a skill comer-fora-ui.

Tarefa: lado do restaurante até a criação da campanha.
1. lib/rules/segment.ts: função pura que recebe os clientes, os filtros e as campanhas ativas e devolve elegíveis e excluídos (R1, R4). Escreva os testes.
2. lib/rules/assignment.ts: sorteio 80/20 determinístico pela semente (R5). Escreva os testes, incluindo "mesma semente, mesmo resultado".
3. PartnerShell e /restaurante: KPIs da base, card da palavra do dia com o botão "Gerar nova palavra" (R20), lista de campanhas, "Nova campanha" e "Reiniciar demo" com confirmação (R19).
4. /restaurante/campanhas/nova: SegmentBuilder com contador ao vivo (R2), aviso de excluídos (R4), bloqueio abaixo de 50 com explicação (R3), BenefitPicker com os 4 tipos (R6), validade (R7), custo estimado por resgate, ControlSplitBar e "Criar campanha".
5. Criar a campanha grava a campanha e as atribuições numa única operação no servidor e redireciona para /restaurante/campanhas/[id] (status draft, por enquanto só um resumo).

Siga a skill comer-fora-ui em cada tela (passos 1 a 6).
```

---

## Fase 3 — Convites com IA

**Marco:** gerar os convites, ver a amostra marcada "IA" ou "Modelo" e aprovar o envio. Sem a `GEMINI_API_KEY`, o modelo de reserva assume e o fluxo continua.

```text
Leia SPEC.md §5 (R8–R12) e §6 inteiro.

Antes de codar, consulte a documentação atual do Gemini (ai.google.dev) para confirmar: o nome do modelo Flash recomendado e a forma vigente, na SDK @google/genai, de pedir saída JSON com schema. Me diga o que encontrou.

Tarefa:
1. lib/ai/validateInvite.ts: validações V1 a V6 como função pura, com testes (casos que passam e que falham em cada regra).
2. lib/ai/invites.ts: PROMPT_VERSION, montagem do prompt (sem dado pessoal), chamada ao Gemini com saída estruturada, tempo limite de 15 s, 1 nova tentativa, modelo de reserva, registro em ai_logs. Chamada só no servidor.
3. Geração por grupo de perfil (favorite_item × usual_shift) com até 4 chamadas em paralelo; transições de status draft → generating → ready (R8, R9).
4. Em /restaurante/campanhas/[id]: botão "Gerar convites com IA" com progresso, InvitePreviewList com até 6 exemplos marcados "IA" ou "Modelo", "Regenerar" por grupo (R10) e "Aprovar e enviar" com confirmação (R11).
5. Registre em PROMPTS.md, na seção "Registro de prompts", a versão 1 do prompt.

Siga a skill comer-fora-ui.
```

---

## Fase 4 — Lado do cliente e check-in

**Marco:** pelo celular, escolher um perfil convidado, abrir o convite, salvar e fazer check-in com a palavra do dia. O perfil passa a mostrar "1 visita".

```text
Leia SPEC.md §3 (rotas /cliente), §5 (R12–R18), DESIGN.md §4.2 e §8, e a skill comer-fora-ui.

Tarefa: simulação do app do cliente, mobile-first, dentro da moldura de celular no desktop.
1. /cliente: escolha de perfil com a etiqueta "Tem convite", "Grupo de comparação" ou "Fora da campanha". Mostre primeiro os que têm convite.
2. /cliente/[customerId]: início do Comer Fora (HeroComerFora, JourneyStrip, BenefitCategoryCards, seção "Convites pra você" com InviteCard, "Perto de você") e BottomNav.
3. /cliente/[customerId]/pedidos: histórico de pedidos com o PostOrderInvite abaixo do pedido mais recente do restaurante.
4. /cliente/[customerId]/convites/[inviteId]: convite completo; abrir muda para opened; "Salvar benefício"; "Não tenho interesse"; "Estou no restaurante" abre o CheckinSheet (R13).
5. Check-in atômico no servidor (R14–R18), com mensagens de sucesso e erro do DESIGN.md §11 e aria-live.
6. /cliente/[customerId]/restaurante/[restaurantId]: check-in orgânico (R16).
7. /cliente/[customerId]/perfil: ProfileStats e "Seus restaurantes".
8. Garanta que clientes do grupo de comparação nunca vejam o convite (R12).

Siga a skill comer-fora-ui.
```

---

## Fase 5 — Resultados

**Marco:** a campanha anterior mostra o resultado simulado e rotulado; a campanha ao vivo mostra a visita feita na Fase 4.

```text
Leia SPEC.md §7.

Tarefa:
1. lib/metrics/campaign.ts: funções puras para taxas, diferença, visitas a mais, custo por visita a mais, funil e (opcional) teste z de duas proporções em linguagem simples. Escreva os testes.
2. Em /restaurante/campanhas/[id], para campanhas enviadas ou encerradas: KpiTiles (visitas a mais em destaque), ResultsChart (convidado contra comparação, com rótulos de valor), funil enviados → abertos → salvos → usados, custo por visita a mais e um InfoCallout explicando o grupo de comparação em linguagem simples.
3. Rótulo "resultado simulado" na campanha do seed. Aviso na campanha ao vivo: "Na vida real, o resultado é lido depois de 30 dias."

Siga a skill comer-fora-ui.
```

---

## Fase 6 — Guia da demo, acabamento e acessibilidade

**Marco:** uma pessoa que nunca viu o produto completa o fluxo sozinha a partir de `/`.

```text
Leia DESIGN.md inteiro e a skill comer-fora-ui.

Tarefa:
1. Página / final: o que é o protótipo (3 frases), o DemoGuide com 5 passos e links diretos (criar campanha → gerar convites → enviar → virar cliente e fazer check-in → ver resultado) e o aviso de dados fictícios.
2. Revise TODAS as telas com o checklist do passo 6 da skill (360px, 430px e 1280px; estados; contraste; foco; textos; um primário por tela) e corrija o que falhar.
3. Revise toda a microcopy com o DESIGN.md §11.
4. Rode build, lint e testes. Liste o que eu devo testar manualmente.
```

---

## Fase 7 — Entrega

**Marco:** os critérios de aceite do `SPEC.md` §11 estão todos marcados.

```text
Leia SPEC.md §11.

Tarefa:
1. Percorra o checklist de critérios de aceite. Para cada item, diga como verificar e, se der, verifique pelo código ou com testes.
2. Confirme que nenhuma chave aparece no código, no histórico do Git ou no navegador.
3. Escreva um README.md curto: o que é, link público, como rodar localmente, stack e o que é simulado.
4. Gere um resumo do "Registro de prompts" para o slide do processo.
```

---

## Registro de prompts (alimenta o slide do processo)

Atualize a cada mudança relevante no prompt de IA do produto ou no jeito de conduzir o Claude Code.

| Data e hora | Onde | Versão | O que mudou | Por quê |
|---|---|---|---|---|
| 06/12 | Descoberta | — | Prompt mestre de descoberta com hierarquia de fontes, fato contra hipótese e matriz ponderada | Comparar 6 propostas antes de escolher |
| 06/12 | Documentação | — | CLAUDE.md, SPEC.md, DESIGN.md, PROMPTS.md e a skill comer-fora-ui | Dar regras fixas ao Claude Code e construir em fases verificáveis |
| 07/12 | Convite (Gemini) | v1 | Primeira versão (`lib/ai/invites.ts`, modelo `gemini-3.6-flash`, thinking `MINIMAL`; o 3.8 não respondeu em 30 s nos testes). Instrução de sistema com o tom do app e as regras V2–V5 escritas para o modelo. Entrada só com restaurante, prato favorito, turno, rótulo do benefício e validade, sem nenhum dado de cliente. Saída em JSON com schema gerado do mesmo Zod que valida a resposta. Um modelo por grupo (prato × turno), até 4 chamadas em paralelo e tempo limite de 15 s. Se o código reprovar a resposta, a nova tentativa leva o motivo ("V3: o texto precisa citar…"). Se falhar de novo, entra o modelo de reserva. O texto de reserva passou a usar "o sabor de {prato}" para evitar erro de gênero ("o lasanha") | A IA só escreve texto; o código decide se o texto vale. Mandar o motivo da reprovação aumenta a chance de acerto na segunda tentativa sem gastar uma terceira chamada |
| 07/12 | Convite (Gemini) | v2 | Texto do prompt igual ao da v1. O que mudou foi a forma de chamar: uma lista de modelos em ordem (`lib/ai/models.ts`), com `gemini-3.5-flash-lite` como principal (`GEMINI_MODEL`), depois `gemini-3.8-flash` (thinking `LOW`, porque recusa `MINIMAL`) e `gemini-3.6-flash`. Erro 429, erro 5xx ou passar de 15 s levam ao próximo modelo. Cada grupo tem uma única nova tentativa: se o texto reprovar, no mesmo modelo e com o motivo; se todos os modelos falharem com algum 429, no modelo que pediu espera, depois do retry-after (até 10 s; pedido maior pula o modelo). No máximo 3 chamadas em paralelo, com orçamento total de 110 s por geração: nenhuma chamada começa se não couber inteira, e os grupos restantes usam o modelo padrão, com "Prazo total esgotado" em `ai_logs`. Tempos e modelos ficam em constantes em `lib/ai/models.ts`. A tela mostra "Gerando convites: X de Y grupos" e, no fim, "Z escritos pela IA e W pelo modelo padrão". A amostra mostra qual modelo escreveu cada texto ("IA · Flash Lite") | Os limites da cota gratuita do Gemini e a sobrecarga dos modelos faziam grupos caírem no modelo de reserva. Trocar de modelo aproveita a cota separada de cada um, sem passar do tempo da rota na Vercel |

### Resumo para o slide do processo

- **Descoberta antes de código:** um prompt de descoberta comparou 6 propostas numa matriz ponderada, separando fato de hipótese.
- **Regras fixas para o Claude Code:** `CLAUDE.md` (regras), `SPEC.md` (comportamento, R1–R20), `DESIGN.md` (aparência) e a skill `comer-fora-ui` (processo de tela). Em conflito, o SPEC decide o comportamento e o DESIGN, a aparência.
- **8 fases com marco testável:** cada fase começa em plan mode, com aprovação humana antes do código, e termina com build, lint e testes verdes e commit. `/clear` entre fases.
- **IA com controle (prompt v2, Gemini Flash):** a IA só escreve o texto; o código valida (V1–V6). Se reprovar, a nova tentativa leva o motivo da reprovação. Se o modelo estiver sem cota ou sobrecarregado, a chamada passa ao próximo modelo da lista. Se nada der certo, entra um modelo de reserva. Toda chamada fica em `ai_logs`, com o modelo e a versão do prompt.
- **Privacidade por construção:** nenhum dado de cliente vai para o modelo, só restaurante, prato favorito, turno, benefício e validade. O apelido entra depois, pelo código.
- **Resultado:** 166 testes unitários nas regras puras (segmento, sorteio, métricas, validação do texto) e um link público sem login.
