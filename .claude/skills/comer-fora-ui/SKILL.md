---
name: comer-fora-ui
description: Processo obrigatório para criar ou alterar qualquer tela ou componente do protótipo Ponte Delivery → Salão (iFood Comer Fora). Use sempre que for construir interface, revisar UX, ajustar layout, escrever microcopy ou polir visual neste projeto.
---

# Skill: interface do Comer Fora (Ponte Delivery → Salão)

Você está construindo um protótipo que será avaliado ao vivo por gestores de produto, tecnologia e negócio do iFood. A interface precisa ser **bonita, profissional, fiel à identidade do iFood e fácil de usar por alguém que nunca viu o produto**. Siga os passos abaixo em toda tela.

## Fontes obrigatórias

- `DESIGN.md`: tokens, componentes, Do's and Don'ts, tom de voz. **Lei.**
- `SPEC.md`: o que a tela precisa fazer, regras de negócio e estados.
- Se as skills ou plugins de design da Anthropic estiverem disponíveis (como `frontend-design`), use-os para direção visual e acabamento, sem contrariar o `DESIGN.md`.

## Passo 1 — Defina a tela antes de codar

Escreva em 4 linhas, na resposta e não no código:
1. **Quem** usa a tela (dono do restaurante ou cliente) e em que momento da jornada.
2. **Objetivo único** da tela.
3. **Ação primária** (só uma; é o único botão `primary`).
4. **Sinal de sucesso**: o que o usuário vê quando deu certo.

## Passo 2 — Monte com o que já existe

- Use os componentes da Seção 4 do `DESIGN.md` e os tokens do Apêndice.
- Superfície **Cliente**: mobile-first, até 430px, moldura de celular no desktop, `BottomNav`, linguagem do app.
- Superfície **Restaurante**: `PartnerShell`, fundo `cream-50`, densidade padrão, números com frase explicativa.
- Precisa de um componente novo? Crie em `components/ui/` (ou na pasta da superfície) e registre na Seção 4 do `DESIGN.md`.

## Passo 3 — Boas práticas de UX (checklist)

- **Hierarquia clara:** um título, uma ação primária, o resto em segundo plano. Leitura em F/Z, o mais importante no topo.
- **Lei de Hick:** no máximo 5 opções por decisão; agrupe o resto ou use revelação progressiva.
- **Lei de Fitts:** CTAs grandes (48px de altura), perto do polegar no mobile (base da tela ou dentro do sheet).
- **Feedback imediato:** toda ação responde em até 100ms (estado de loading no botão, skeleton, toast).
- **Prevenção de erro:** confirmação para ações irreversíveis (enviar convites, reiniciar demo); botões desabilitados explicam o porquê.
- **Recuperação:** mensagens de erro dizem o que aconteceu e o que fazer.
- **Reconhecimento em vez de memória:** a palavra do dia aparece no painel; o perfil mostra em qual grupo está.
- **Consistência:** mesmos termos do app e do `DESIGN.md` §11 (ex.: "Leve 2, pague 1", "check-in", "salão").
- **Estados completos:** carregando (skeleton), vazio (com ação sugerida), erro (com recuperação), sucesso.
- **Guia da demo:** o avaliador sempre sabe o próximo passo (`DemoGuide` e links de atalho).

## Passo 4 — Acessibilidade (WCAG 2.2 AA)

- Contraste conforme a tabela 2.5 do `DESIGN.md` (atenção: `brand-red` só em texto grande; `grey-400` nunca em texto).
- HTML semântico: `button` para ação, `a` para navegação, `h1` a `h3` sem pular níveis, listas e tabelas reais.
- Todo campo com `label` visível; erros ligados por `aria-describedby`.
- Foco visível em tudo (anel de 2px `grey-800` com offset de 2px). Ordem de tabulação lógica. Sheets e modais prendem o foco e fecham com Esc.
- `aria-live="polite"` para resultados de check-in, geração de convites e toasts.
- Ícone sozinho sempre com `aria-label`. Imagens decorativas com `alt=""`.
- Nunca use cor como único indicador.
- Respeite `prefers-reduced-motion`.

## Passo 5 — Microcopy

- Português do Brasil, frases curtas, sentence case.
- Botões com verbo no imperativo ("Criar campanha", "Salvar benefício", "Fazer check-in").
- Cliente: tom próximo e leve. Restaurante: claro e objetivo, conceitos estatísticos em linguagem simples ("grupo de comparação", "visitas a mais").
- Nunca revele rastreamento no texto voltado ao cliente.

## Passo 6 — Revisão antes de dar a tela por pronta

Responda a cada item com sim ou não. Corrija tudo que for não.

- [ ] Só um botão `primary` na tela?
- [ ] Só tokens do `DESIGN.md`, sem hex ou px soltos?
- [ ] Funciona em 360px, 430px e 1280px?
- [ ] Estados de carregando, vazio, erro e sucesso implementados?
- [ ] Contraste e foco visível conforme o `DESIGN.md`?
- [ ] Textos conforme o §11 do `DESIGN.md`, sem "Ifood" e sem jargão?
- [ ] `PrototypeRibbon` visível?
- [ ] Logo só pelo `BrandLogo`, na versão certa para o fundo, com no mínimo 28px e área de respiro (`DESIGN.md` §1.1)?
- [ ] Nenhum dado, nome, foto ou logo real?
- [ ] O avaliador entende o que fazer em 5 segundos?

Ao terminar, liste em 3 a 5 linhas o que o usuário deve verificar manualmente na tela.
