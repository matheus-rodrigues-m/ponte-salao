# CLAUDE.md

Projeto: **Ponte Delivery → Salão**, protótipo para o case AI Builder do iFood Comer Fora. O restaurante convida clientes de delivery que moram perto para a primeira visita ao salão; a IA escreve os convites; um grupo de comparação mostra quantas visitas o convite gerou a mais.

Entrega: link público funcionando até **07/12, 22h**. Prazo curto: prefira o simples que funciona ao sofisticado que pode quebrar.

## Documentos do projeto (leia antes de cada fase)

| Arquivo | O que é | Quando ler |
|---|---|---|
| `SPEC.md` | Produto, rotas, modelo de dados, regras de negócio (R1–R20), IA (V1–V6), métricas e critérios de aceite | Sempre que for implementar ou alterar comportamento |
| `DESIGN.md` | Identidade visual (baseada no guia do iFood), tokens, componentes, regras de UI, tom de voz | Sempre que for criar ou alterar interface |
| `PROMPTS.md` | Prompts de cada fase e registro da evolução dos prompts | No início de cada fase |
| `.claude/skills/comer-fora-ui/SKILL.md` | Processo obrigatório para construir telas | A cada tela ou componente |

Em conflito: `SPEC.md` decide comportamento; `DESIGN.md` decide aparência. Se algo não estiver nos dois, **pergunte** em vez de inventar.

## Stack

- Next.js (App Router, TypeScript), Tailwind CSS v4, lucide-react, next/font (DM Sans e Barlow Condensed).
- Supabase (Postgres) acessado **só pelo servidor**, com a chave secreta.
- Google Gemini via `@google/genai`, **só no servidor**, com saída JSON validada por Zod. Confirme na documentação atual (ai.google.dev) o modelo e a forma de saída estruturada antes de codar.
- Vitest para as regras puras em `lib/`.
- Deploy na Vercel. Node 24.

## Regras permanentes

1. **Dados:** só dados fictícios. Nenhum nome, foto, logo ou dado pessoal real, nem de restaurantes vistos no app do iFood.
2. **Segredos:** chaves só em `.env.local` e nas variáveis da Vercel. Nunca em código, nunca com `NEXT_PUBLIC_`, nunca no Git. Mantenha `.env.example` atualizado, sem valores.
3. **Honestidade da demo:** a faixa "Protótipo · dados fictícios" aparece em todas as telas; resultados simulados são rotulados como "simulado".
4. **IA com controle:** a IA só escreve texto. Contagem, sorteio, elegibilidade, benefício, validade e check-in são regras determinísticas em código. Toda chamada é validada, tem modelo de reserva e é registrada em `ai_logs`.
5. **Regras puras e testadas:** segmento, sorteio, métricas e validação de texto ficam em `lib/` como funções puras, com testes.
6. **Idioma:** interface em português do Brasil; código, tabelas e identificadores em inglês.
7. **Marca:** escreva "iFood" (nunca "ifood" ou "Ifood"). O logotipo e o símbolo só aparecem pelo componente `BrandLogo`, usando os arquivos de `public/brand/` e as regras do `DESIGN.md` §1.1. Nunca redesenhe, recolora ou distorça a marca. Peças originais do iFood ficam em `../Case/visual_elements/` (fora do repositório; não commitar essa pasta).
8. **Escopo:** não adicione funcionalidades fora do `SPEC.md` sem perguntar. Se o tempo apertar, siga a ordem de corte do `PROMPTS.md`.

## Regras de design (obrigatórias)

- Antes de qualquer UI, leia o `DESIGN.md` e siga a skill de projeto `comer-fora-ui`.
- Use os tokens do Apêndice do `DESIGN.md` (tema do Tailwind). Nada de hex ou px soltos nos componentes.
- Reutilize os componentes da Seção 4 do `DESIGN.md`; componente novo é registrado lá.
- Se as skills ou plugins de design da Anthropic estiverem disponíveis (ex.: `frontend-design`), use-os para elevar a qualidade visual e de UX, mas o `DESIGN.md` vence em qualquer conflito.
- Toda tela tem estados de carregando, vazio e erro, foco visível, alvos de toque ≥ 44px e contraste conforme a Seção 2.5 do `DESIGN.md`.

## Forma de trabalhar

- Trabalhe **uma fase do `PROMPTS.md` por vez**. Comece cada fase propondo um plano curto e aguarde aprovação antes de escrever código.
- Ao fim de cada fase, rode `npm run build`, `npm run lint` e os testes, liste o que foi feito e o que verificar manualmente, e sugira a mensagem de commit.
- Não crie arquivos de documentação além dos existentes, salvo pedido.
- Ao mudar um prompt de IA, incremente `PROMPT_VERSION` e registre a mudança no "Registro de prompts" do `PROMPTS.md`.

## Observação de setup

Na Fase 0, a skill de interface chega em `_setup/comer-fora-ui/` e deve ser movida para `.claude/skills/comer-fora-ui/`; os arquivos de marca chegam em `_setup/brand/` e devem ser movidos para `public/brand/`.

Esta pasta já contém arquivos (`CLAUDE.md`, `DESIGN.md`, `SPEC.md`, `PROMPTS.md`, `.claude/`), e o `create-next-app` se recusa a rodar numa pasta com arquivos que ele não reconhece. Gere o projeto numa subpasta temporária (ex.: `_scaffold`), mova o conteúdo, incluindo arquivos ocultos, para a raiz sem sobrescrever os documentos acima, e apague a subpasta.
