# SPEC.md — Ponte Delivery → Salão

> Especificação funcional do MVP. Fonte de verdade de **produto e regras de negócio**. Design está em `DESIGN.md`; a ordem de construção está em `PROMPTS.md`.
> Regras marcadas como **(hipotética)** são decisões do protótipo, não políticas do iFood.

---

## 1. Resumo

**Problema.** O restaurante não consegue chegar a quem já gosta da comida dele pelo delivery mas nunca foi ao salão. Quando dá um benefício, não sabe se trouxe gente nova ou só subsidiou quem viria de qualquer jeito.

**Solução.**
1. O restaurante escolhe um **segmento** entre seus clientes de delivery: moram ou trabalham perto, pedem com frequência e nunca visitaram o salão.
2. O sistema separa **20% do segmento como grupo de comparação**, que não recebe nada.
3. A **IA escreve os convites** para o restante; o dono revisa e aprova o envio.
4. O cliente recebe o convite no app (simulado), salva o benefício e faz **check-in** no salão.
5. O painel compara a taxa de primeira visita de quem recebeu o convite com a do grupo de comparação e mostra **quantas visitas o convite gerou a mais**.

**Público.** Principal: dono de restaurante com salão e base de delivery. Secundário: cliente de delivery do restaurante.

**Métrica principal.** Visitas a mais por causa do convite = (taxa de 1ª visita do grupo convidado − taxa do grupo de comparação) × número de convidados, numa janela de 30 dias.

**Contexto do case.** Projeto para o case AI Builder do iFood. Todos os dados são fictícios. Nada aqui se integra a sistemas reais do iFood.

---

## 2. Escopo do MVP

### Dentro
- Um restaurante de demonstração com cardápio, base de 300 clientes de delivery fictícios e uma campanha anterior encerrada (com resultado simulado e rotulado).
- Criação de campanha: segmento, benefício, validade, sorteio do grupo de comparação.
- Geração dos convites com IA (Gemini) por grupo de perfil, com validação e modelo de reserva.
- Revisão de amostra e aprovação do envio.
- Lado do cliente: escolha de perfil, início do Comer Fora com "Convites pra você", histórico de pedidos com convite, convite, salvar benefício, check-in com palavra do dia, perfil com visitas.
- Resultados da campanha: grupo convidado contra grupo de comparação, visitas a mais, custo por visita a mais.
- Botão "Reiniciar demo".

### Fora (citar no pitch como evolução)
- Envio real (push, e-mail, WhatsApp), login real, pagamento, reserva de mesa, várias lojas por dono, integração com CRM 1:1, Portal do Parceiro ou app reais, n8n.

---

## 3. Mapa de rotas

| Rota | Superfície | Propósito |
|---|---|---|
| `/` | Ambas | Página inicial da demo: o que é o protótipo, `DemoGuide` com os passos e botões "Sou o restaurante" e "Sou o cliente" |
| `/restaurante` | Restaurante | Visão geral: KPIs da base, palavra do dia, lista de campanhas, botão "Nova campanha", "Reiniciar demo" |
| `/restaurante/clientes` | Restaurante | Tabela da base fictícia de clientes de delivery, com filtros |
| `/restaurante/campanhas/nova` | Restaurante | `SegmentBuilder` com contador ao vivo, `BenefitPicker`, validade, custo estimado por resgate, `ControlSplitBar` e botão "Criar campanha" |
| `/restaurante/campanhas/[id]` | Restaurante | Status da campanha. Rascunho: gerar convites com IA, revisar amostra, aprovar envio. Enviada ou encerrada: resultados |
| `/cliente` | Cliente | Escolha de um perfil fictício. Cada perfil mostra uma etiqueta: "Tem convite", "Grupo de comparação" ou "Fora da campanha" |
| `/cliente/[customerId]` | Cliente | Início do Comer Fora simulado: hero, `JourneyStrip`, cartões de benefício, seção **"Convites pra você"** e "Perto de você" |
| `/cliente/[customerId]/pedidos` | Cliente | Histórico de pedidos de delivery fictícios; abaixo do pedido mais recente do restaurante, o `PostOrderInvite` |
| `/cliente/[customerId]/convites/[inviteId]` | Cliente | Convite completo, "Salvar benefício", "Estou no restaurante" (abre o `CheckinSheet`) |
| `/cliente/[customerId]/restaurante/[restaurantId]` | Cliente | Página do restaurante no Comer Fora; permite check-in orgânico, sem convite |
| `/cliente/[customerId]/perfil` | Cliente | `ProfileStats` (Visitas, Reservas, Avaliações) e "Seus restaurantes" |

Todas as telas mostram a `PrototypeRibbon` com o seletor Restaurante | Cliente.

---

## 4. Modelo de dados (Supabase / Postgres)

Convenções: `id uuid primary key default gen_random_uuid()`, `created_at timestamptz default now()`, nomes de tabela e coluna em inglês (snake_case), textos de interface em português.

| Tabela | Colunas principais | Observações |
|---|---|---|
| `restaurants` | `name`, `cuisine`, `neighborhood`, `daily_word`, `daily_word_date` | Uma linha de demo. A palavra do dia muda pelo botão "Gerar nova palavra" |
| `menu_items` | `restaurant_id`, `name`, `category` (`principal`, `entrada`, `sobremesa`, `bebida`), `price_cents` | 12 itens fictícios |
| `customers` | `nickname`, `distance_km` numeric, `orders_12m` int, `favorite_item_id`, `usual_shift` (`almoco`, `jantar`), `has_visited_salon` bool, `is_seed` bool | Base sintética de 300 clientes de delivery do restaurante de demo |
| `delivery_orders` | `customer_id`, `restaurant_id`, `item_id`, `ordered_at` | Só os 3 últimos pedidos por cliente, para o histórico do lado do cliente |
| `campaigns` | `restaurant_id`, `name`, `status` (`draft`, `generating`, `ready`, `sent`, `closed`), `filters` jsonb, `benefit_type`, `benefit_detail` jsonb, `benefit_label`, `cost_per_redemption_cents`, `valid_days`, `control_ratio` (0.20), `random_seed`, `sent_at`, `is_seed` bool | Uma campanha anterior com `is_seed = true` e `status = closed` |
| `campaign_assignments` | `campaign_id`, `customer_id`, `group` (`test`, `control`) | Único por (`campaign_id`, `customer_id`). Criado uma única vez |
| `invite_templates` | `campaign_id`, `group_key` (ex.: `"item:<id>|shift:jantar"`), `title`, `body_template`, `source` (`ai`, `fallback`), `validation` jsonb | Um modelo por grupo de perfil |
| `invites` | `campaign_id`, `customer_id`, `template_id`, `title`, `body`, `status` (`pending`, `sent`, `opened`, `saved`, `redeemed`, `expired`, `declined`), `expires_at`, `redeemed_at` | Só para o grupo `test`. Único por (`campaign_id`, `customer_id`) |
| `visits` | `customer_id`, `restaurant_id`, `invite_id` nullable, `source` (`invite`, `organic`), `is_first_visit` bool, `visited_at`, `is_simulated` bool | Check-ins no salão. `is_simulated = true` só no seed |
| `ai_logs` | `campaign_id`, `group_key`, `model`, `prompt_version`, `input_summary` jsonb, `output` jsonb, `ok` bool, `error`, `latency_ms` | Registro de toda chamada à IA |

**Acesso:** Row Level Security **ligado em todas as tabelas, sem políticas públicas**. Toda leitura e escrita passa pelo servidor (Server Actions ou Route Handlers) com a chave secreta do Supabase. Nenhuma chave vai para o navegador.

**Arquivos esperados:** `supabase/schema.sql` (DDL, rodado no SQL Editor do Supabase) e `scripts/seed.ts` (rodado com `npx tsx scripts/seed.ts`, idempotente).

---

## 5. Regras de negócio

Cada regra deve virar código **e** um teste ou verificação manual listada em §11.

**Segmento e campanha**
- **R1.** Filtros do segmento: distância máxima (0,5 a 5 km), pedidos por mês mínimos (`orders_12m / 12`, de 1 a 8), turno (almoço, jantar ou qualquer). `has_visited_salon = false` é sempre aplicado.
- **R2.** O contador do segmento atualiza a cada mudança de filtro.
- **R3 (hipotética).** Segmento com menos de 50 clientes não pode virar campanha. O botão fica desabilitado, com a explicação: "Com menos de 50 clientes, a comparação não é confiável."
- **R4.** Um cliente só pode estar em uma campanha não encerrada por vez. Quem já está numa campanha ativa sai do segmento, e o contador mostra quantos foram excluídos por isso.
- **R5.** Ao criar a campanha, o sistema sorteia `control_ratio` (20%) do segmento como grupo de comparação, usando um gerador pseudoaleatório com `random_seed` gravado. O sorteio acontece **uma única vez**. Recarregar a página ou reabrir a campanha não refaz nada.
- **R6.** Tipos de benefício e rótulos (`benefit_label`):
  - `leve2pague1` → "Leve 2, pague 1"
  - `cortesia` com detalhe `sobremesa`, `entrada` ou `bebida` → "Ganhe cortesia: sobremesa" (etc.)
  - `desconto_local` com valor em R$ → "R$ 15 no local"
  - `cashback` com percentual → "10% de cashback"
- **R7.** Validade de 7 a 30 dias (padrão 30), contada a partir do envio.

**Convites**
- **R8.** A geração cria um modelo por grupo de perfil (`favorite_item` × `usual_shift`) do grupo de teste, numa chamada à IA por grupo, com até 4 chamadas em paralelo. Os convites individuais são montados preenchendo os placeholders.
- **R9.** O status da campanha vai de `draft` para `generating`, depois `ready`. Em caso de falha total, volta a `draft` com mensagem de erro e a opção de tentar de novo.
- **R10.** O dono vê uma amostra de até 6 convites, um por grupo, e pode regenerar o modelo de um grupo específico.
- **R11.** "Aprovar e enviar" pede confirmação ("Enviar {n} convites? Essa ação não pode ser desfeita."). Com a confirmação, os convites passam a `sent`, `sent_at` é gravado e `expires_at` = `sent_at` + `valid_days`.
- **R12.** Nenhum cliente do grupo `control` recebe convite, nem vê convite daquela campanha em nenhuma tela.

**Cliente e check-in**
- **R13.** Abrir o convite muda o status de `sent` para `opened`. "Salvar benefício" muda para `saved`. "Não tenho interesse" muda para `declined`.
- **R14.** O check-in exige a palavra do dia do restaurante, sem diferenciar maiúsculas, minúsculas e acentos. Errar mostra: "A palavra do dia não confere. Peça ao atendente e tente de novo." Não há limite de tentativas no protótipo.
- **R15.** Check-in com convite `saved` e dentro da validade registra uma `visit` com `source = invite` e muda o convite para `redeemed`. O benefício é de uso único: uma segunda tentativa avisa que já foi usado.
- **R16.** Check-in sem convite, ou com convite vencido, registra `source = organic`.
- **R17.** `is_first_visit = true` quando o cliente não tem nenhuma visita anterior àquele restaurante. Só primeiras visitas entram no resultado.
- **R18.** Dois toques rápidos em "Fazer check-in" não podem criar duas visitas: a operação é atômica no servidor.

**Demo**
- **R19.** "Reiniciar demo" apaga campanhas, convites, modelos, logs e visitas com `is_seed = false` / `is_simulated = false`, e mantém o seed. Pede confirmação.
- **R20.** A palavra do dia aparece no painel do restaurante em destaque, como se a equipe a informasse no salão.

---

## 6. IA — geração de convites

**Provedor:** Google Gemini pela SDK oficial `@google/genai`. Antes de escrever o código, **consultar a documentação atual** (ai.google.dev) para confirmar o nome do modelo e a forma vigente de pedir saída estruturada em JSON (JSON Schema). O modelo vem da variável de ambiente `GEMINI_MODEL` (usar um modelo da linha Flash) e a chave de `GEMINI_API_KEY`. A chamada roda **só no servidor**.

**Tarefa.** Para cada grupo de perfil, escrever um convite curto e caloroso para a primeira visita ao salão.

**Entrada enviada ao modelo (nada pessoal):**
```json
{
  "restaurante": { "nome": "...", "cozinha": "...", "bairro": "..." },
  "grupo": { "prato_favorito": "...", "turno": "almoco | jantar" },
  "beneficio_rotulo": "Leve 2, pague 1",
  "validade_dias": 30,
  "tom": "próximo, leve, como o app do iFood"
}
```

**Saída exigida (JSON validado com Zod no servidor):**
```json
{
  "titulo": "string, até 60 caracteres",
  "texto": "string, até 240 caracteres, contendo exatamente os placeholders {apelido} e {beneficio}",
  "justificativa": "string curta, para log; não aparece ao cliente"
}
```

**Regras de validação (código, não modelo):**
- V1. O JSON passa no schema Zod.
- V2. `texto` contém `{apelido}` e `{beneficio}` exatamente uma vez cada.
- V3. `texto` cita o `prato_favorito` do grupo e o nome do restaurante.
- V4. `texto` não contém valores em reais, percentuais ou datas. O benefício e a validade entram pelo código.
- V5. `texto` não contém termos que revelem rastreamento. Lista mínima, sem diferenciar maiúsculas: "vimos que", "notamos", "toda sexta", "todo sábado", "sempre pede", "rastre", "seus dados", "histórico".
- V6. Depois de preenchido, o texto final tem no máximo 280 caracteres.

**Modelo de reserva** (usado se a API falhar, estourar o tempo de 15 s ou a validação reprovar após 1 nova tentativa):
- Título: "Que tal conhecer o salão?"
- Texto: "{apelido}, o {prato} que você pede no delivery fica ainda melhor no salão da {restaurante}. Vem conhecer: {beneficio} na sua primeira visita."

**Rastreabilidade:** toda chamada grava `ai_logs` (versão do prompt, entrada resumida, saída, se passou na validação, erro e latência). O modelo gerado guarda `source` (`ai` ou `fallback`) e o resultado de cada validação em `validation`. O painel mostra em cada convite da amostra se ele veio da IA ou do modelo de reserva.

**Versão do prompt:** constante `PROMPT_VERSION` no código. Cada mudança relevante incrementa a versão e entra no "Registro de prompts" do `PROMPTS.md`, que alimenta o slide do processo.

---

## 7. Métricas e resultados

Para uma campanha enviada:

| Métrica | Cálculo |
|---|---|
| Convidados (`n_t`) | Atribuições `test` |
| Comparação (`n_c`) | Atribuições `control` |
| Taxa do grupo convidado | Clientes `test` com primeira visita entre `sent_at` e `sent_at + 30 dias` ÷ `n_t` |
| Taxa do grupo de comparação | Mesma regra para `control` (qualquer origem) ÷ `n_c` |
| **Diferença (pontos percentuais)** | taxa convidado − taxa comparação |
| **Visitas a mais por causa do convite** | diferença × `n_t`, arredondado para baixo |
| Custo por visita a mais | (convites `redeemed` × `cost_per_redemption_cents`) ÷ visitas a mais. Só é mostrado se houver visitas a mais > 0 |
| Funil do convite | enviados → abertos → salvos → usados |
| Força do sinal (opcional) | Teste z de duas proporções, mostrado em linguagem simples: "sinal forte" (p < 0,05), "sinal moderado" (p < 0,2), "ainda inconclusivo" |

**Campanha anterior (seed):** 120 clientes elegíveis, 96 convidados e 24 na comparação. Primeiras visitas simuladas: cerca de 18% no grupo convidado e 7% na comparação. Visitas marcadas `is_simulated = true` e rótulo "resultado simulado" na tela.

**Campanha ao vivo na demo:** conta só as visitas reais feitas pelo avaliador. A tela explica: "Na vida real, o resultado é lido depois de 30 dias."

---

## 8. Seed (dados sintéticos)

Gerado por `scripts/seed.ts` com semente fixa (mesmo resultado sempre). Nenhum nome real de pessoa ou restaurante.

- **Restaurante:** "Cantina Nonna Lia", italiana, bairro "Vila Aurora" (fictícios).
- **Cardápio:** 12 itens (6 principais, 2 entradas, 2 sobremesas, 2 bebidas) com preços de R$ 18 a R$ 89.
- **300 clientes:**
  - `nickname`: primeiro nome comum mais inicial (ex.: "Ana P."), a partir de uma lista fixa.
  - `distance_km`: concentrada entre 0,3 e 3 km, cauda até 8 km.
  - `orders_12m`: entre 2 e 96, a maioria entre 6 e 36.
  - `favorite_item_id`: só pratos principais, com 2 ou 3 pratos dominantes, para gerar poucos grupos de perfil.
  - `usual_shift`: 55% jantar, 45% almoço.
  - `has_visited_salon`: 15% true.
- **Pedidos:** os 3 pedidos mais recentes por cliente, nos últimos 60 dias.
- **Campanha anterior:** como em §7, com convites, modelos (`source = ai`, texto pronto) e visitas simuladas.

---

## 9. Arquitetura

- **Next.js** (App Router, TypeScript, Server Components por padrão; Server Actions para mutações). Publicado na **Vercel**.
- **Tailwind CSS v4** com os tokens do Apêndice do `DESIGN.md`. Ícones **lucide-react**. Fontes por `next/font/google` (DM Sans e Barlow Condensed).
- **Supabase** (Postgres) via `@supabase/supabase-js`, com um cliente só de servidor (`lib/supabase/server.ts`, importando `server-only`).
- **Gemini** via `@google/genai` em `lib/ai/invites.ts`; validação com **Zod**.
- **Estrutura sugerida:** `app/` (rotas), `components/ui/` (componentes do DESIGN.md), `components/cliente/`, `components/restaurante/`, `lib/` (supabase, ai, rules, metrics, random), `supabase/schema.sql`, `scripts/seed.ts`.
- **Regras de negócio puras** (segmento, sorteio, métricas, validação de texto) em `lib/` como funções sem efeitos colaterais, com testes unitários (Vitest), para poder mudar ao vivo com segurança.

**Variáveis de ambiente** (`.env.local` e Vercel; nunca commitadas):

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do projeto |
| `SUPABASE_SECRET_KEY` | Chave secreta (secret / service_role). Só no servidor |
| `GEMINI_API_KEY` | Chave do Gemini. Só no servidor |
| `GEMINI_MODEL` | Nome do modelo Flash em uso |

Criar `.env.example` com os nomes, sem valores.

---

## 10. Não funcionais

- Interface em português do Brasil; código e identificadores em inglês.
- Acessibilidade WCAG 2.2 AA (exceções documentadas no DESIGN.md §2.5).
- Toda tela com estados de carregando, vazio e erro.
- Nenhuma tela depende do desenvolvedor: o avaliador completa o fluxo sozinho, guiado pelo `DemoGuide`.
- Nenhum dado pessoal real. Rótulo "Protótipo · dados fictícios" sempre visível.

---

## 11. Critérios de aceite (checklist da entrega)

- [ ] O link público abre em janela anônima, sem login, e o `DemoGuide` explica o que fazer.
- [ ] Criar uma campanha com segmento ≥ 50 e ver o sorteio 80/20 gravado (recarregar não muda nada).
- [ ] Segmento < 50 bloqueia a criação com explicação.
- [ ] Gerar convites: cada grupo mostra "IA" ou "Modelo"; com a chave do Gemini removida, o modelo de reserva assume e o fluxo continua.
- [ ] Nenhum convite viola V2 a V6.
- [ ] Aprovar o envio pede confirmação; depois disso, só clientes do grupo convidado veem o convite.
- [ ] Do lado do cliente: abrir, salvar, fazer check-in com a palavra certa → visita registrada, convite `redeemed`, perfil com "1 visita".
- [ ] Palavra errada mostra erro com instrução; benefício usado não pode ser usado de novo.
- [ ] Dois toques rápidos no check-in geram uma visita só.
- [ ] A tela de resultados mostra a campanha anterior (rotulada "simulado") e a campanha ao vivo com a visita do avaliador.
- [ ] "Reiniciar demo" volta ao estado do seed.
- [ ] Testes unitários de `lib/` passando (segmento, sorteio, métricas, validação do texto).
- [ ] Nenhuma chave em código, no Git ou no navegador.
