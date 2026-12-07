# DESIGN.md — Ponte Delivery → Salão

> Protótipo do case AI Builder "iFood Comer Fora". O restaurante convida clientes de delivery que moram perto para a primeira visita ao salão, e mede com grupo de comparação quantas visitas o convite gerou.
>
> **Fontes deste arquivo:**
> - **[Guia]** — *Guia de Identidade Visual iFood* (brandbook Foodlovers). Tudo que vem do guia é **regra**.
> - **[App]** — prints do app iFood / Comer Fora (06/12/2026). Valores **observados e aproximados**, usados só onde o guia não cobre interface.
> - **[Derivado]** — valores criados para acessibilidade ou necessidades de UI que o guia não prevê. Não substituem cores oficiais.
> - **[Ativos]** — arquivos de marca em `public/brand/` (logotipo e símbolo, preparados a partir de `../Case/visual_elements/`). Regras de uso na Seção 1.1.
>
> Este arquivo é a fonte de verdade de design. Em conflito com qualquer outra orientação (inclusive skills genéricas de design), **este arquivo vence**.

---

## 0. Superfícies do produto

| Superfície | Quem usa | Referência visual | Viewport |
|---|---|---|---|
| **A. Cliente** (`/cliente/...`) | Avaliador fazendo papel de consumidor | Simulação do app iFood / Comer Fora | Mobile-first, até 430px. No desktop, centralizada numa moldura de celular |
| **B. Restaurante** (`/restaurante/...`) | Avaliador fazendo papel do dono do restaurante | Estilo "Portal do Parceiro": limpo, mais denso, orientado a dados | Desktop-first (≥1024px), responsivo até 360px |

As duas superfícies compartilham os tokens deste arquivo. A diferença é de densidade e de protagonismo do vermelho: forte no Cliente, contido no Restaurante.

---

## 1. Visual Theme

**Theme statement:** apetitoso, próximo, convite.

**Caráter:** o vermelho iFood é a assinatura e chama para a ação ("Go Red!" [Guia]). As superfícies são claras e planas, a comida é protagonista e os benefícios aparecem como selos curtos e legíveis. O tom é de um amigo chamando pra sair, nunca de anúncio agressivo.

**Referências:**
1. Guia de Identidade Visual iFood: "Go Red!", paleta e tipografia.
2. App iFood Comer Fora (prints): cards de restaurante, selos verdes de benefício, cartões de categoria em gradiente vermelho e perfil com contadores.
3. Material Design 3: só a lógica de estados (hover, focus, pressed, disabled), não a estética.

### 1.1 Uso da marca (logotipo e símbolo) [Guia + Ativos]

**Arquivos disponíveis** (em `public/brand/`; nunca redesenhar, nunca usar outros):

| Arquivo | O que é | Quando usar |
|---|---|---|
| `ifood-logo.svg` | Assinatura principal "ifood" com a seta, cor `currentColor` | Componente `BrandLogo` (a cor vem do CSS) |
| `ifood-logo-red.svg` | Assinatura em `#EA1D2C` | Sobre fundo branco ou foto clara |
| `ifood-logo-white.svg` | Assinatura em branco | Sobre `brand-red`, `red-dark`, gradiente do hero ou fundo escuro |
| `ifood-symbol.svg` | Assinatura sorriso (dois "o" e a seta), `currentColor` | Favicon, ícone do app simulado, avatar, cabeçalho compacto |
| `ifood-symbol-red.svg` / `ifood-symbol-white.svg` | Sorriso em vermelho ou branco | Mesmas regras de fundo da assinatura |

Origem: o símbolo é o `ifood.svg` fornecido; a assinatura foi extraída do vetor `ifood-seeklogo.ai` e **recolorida para o vermelho oficial `#EA1D2C`** (o arquivo original vinha em `#B72F32`, fora do guia).

**Regras do guia (obrigatórias):**
- Vermelho só sobre fundo branco ou foto com cores claras predominantes; sobre fundo escuro ou vermelho, a versão branca.
- **Tamanho mínimo digital: 28px de altura** para a assinatura e para o sorriso.
- **Área de respiro:** em volta da assinatura, o dobro da largura da base da letra "i" (na prática, ≥ 25% da altura do logo de cada lado); em volta do sorriso, a altura da seta (≈ 30% da altura do símbolo).
- O sorriso sozinho só onde a pessoa já conhece a marca (ícone do app, favicon, avatar). Na primeira impressão, use a assinatura completa.
- **Nunca:** distorcer a proporção, mudar as cores, separar o "oo" da seta, mudar a posição dos elementos, aplicar sombra, 3D ou qualquer efeito, colocar sobre foto que comprometa a leitura, ou acrescentar ".com.br".

**Onde o logo aparece no protótipo:**
- `HeroComerFora` (lado do cliente): sorriso branco + o texto "Comer Fora" em DM Sans, separados pela área de respiro, como no app. Não criar um novo lockup desenhado.
- `PartnerShell` (lado do restaurante): assinatura vermelha de 28px + o texto "Portal do Parceiro".
- Página `/`: assinatura vermelha, com o título do protótipo.
- Favicon: `app/icon.svg` = `ifood-symbol-red.svg`.

**Honestidade:** usar o logo exige a `PrototypeRibbon` ("Protótipo · dados fictícios") em todas as telas, para o protótipo nunca ser confundido com o produto oficial.

### 1.2 Imagens de comida [Ativos]

Em `../Case/visual_elements/toolkit_com_e_sem_logo/` há peças do toolkit de divulgação do iFood para parceiros (Brasileira, Japa, Lanche, Padaria, Pizza, Sushi; 1080×1080 e 1080×1920). Elas **têm textos e selos aplicados**, então não servem como foto de card do jeito que estão.

- **Padrão:** `FoodImage` com placeholder ilustrado (Seção 4.1).
- **Opcional, se sobrar tempo:** recortar só a área da comida das peças da pasta "SEM LOGO" (script com `sharp`), garantindo que **nenhum texto, selo ou logo** fique no recorte, e salvar em `public/food/` como WebP de até 800px. Cozinhas úteis: Pizza e Brasileira (o restaurante de demonstração é italiano).
- As peças inteiras (com texto) só podem aparecer como ilustração da marca na página `/`, nunca como foto de restaurante.

---

## 2. Color Palette

### 2.1 Cores principais [Guia]

| Token | Hex | Pantone | Uso |
|---|---|---|---|
| `brand-red` | `#EA1D2C` | 185C | Cor institucional. CTA primário, hero, badge "Novo", ícones de marca, série "teste" nos gráficos |
| `white` | `#FFFFFF` | 000C | Superfície principal do app do cliente; texto sobre vermelho |

### 2.2 Cores secundárias [Guia]

| Token | Hex | Pantone | Uso |
|---|---|---|---|
| `red-deep` | `#A02331` | 7427C | Texto vermelho em tamanho pequeno, links, erro (sempre com ícone) |
| `red-dark` | `#9C050B` | 187C | Hover/pressed do botão primário; fundo vermelho com texto pequeno |
| `pink-light` | `#F7ACB7` | 700C | Faixas suaves (ex.: "Acompanhe sua jornada"), seleção suave |
| `pink` | `#DA5D69` | 709C | Fim do gradiente do hero; ilustrações; série secundária em gráficos |
| `cream-50` | `#F5F0EB` | 9285C | Fundo de página do painel do restaurante; fundo em volta da moldura do celular |
| `cream-100` | `#F5E9DA` | 9224C | Placeholder de imagem de comida; cards neutros de destaque |
| `peach` | `#FFDEBB` | 9200C | Destaques suaves; fundo de dicas |
| `apricot` | `#FED298` | 7507C | Realce de "atenção" suave |
| `orange` | `#FFB761` | 1365C | Ícones de desconto/ticket; série de gráfico |
| `grey-400` | `#A6A29F` | Cool Grey 6C | Bordas, divisores, ícones desabilitados, série "comparação" nos gráficos. **Nunca texto** |
| `grey-800` | `#3F3E3E` | Cool Grey 11C | Texto principal |
| `black` | `#000000` | Process Black | Botão escuro (como "Reservar" no app), texto de máximo contraste |

### 2.3 Neutros e semânticos de interface [Derivado / App]

| Token | Hex | Origem | Uso |
|---|---|---|---|
| `grey-600` | `#6E6A68` | Derivado (entre Cool Grey 6C e 11C) | Texto secundário (cozinha, metadados) |
| `grey-200` | `#E6E3E1` | Derivado | Borda de card, chip e input |
| `grey-100` | `#F2F1F0` | App (aprox.) | Fundo do campo de busca e de chips neutros |
| `success-700` | `#0A7A3B` | App (aprox.) | Texto e ícone do selo de benefício |
| `success-50` | `#E8F6EE` | App (aprox.) | Fundo do selo de benefício |
| `warning-700` | `#8A6100` | App (aprox.) | "Fecha em 8 min", alertas de prazo |
| `warning-50` | `#FFF4DC` | Derivado | Fundo de alerta suave |
| `info-700` | `#1F5FAD` | Derivado | Informação neutra (ex.: "como funciona o grupo de comparação") |
| `info-50` | `#E8F0FB` | Derivado | Fundo de caixa informativa |
| `error` | `= red-deep` | Guia | Erro sempre com ícone e texto, nunca só cor |

**Proibido:** o roxo do Clube iFood (visto no app). Ele sinaliza assinatura, e este protótipo não envolve o Clube.

### 2.4 Gradiente do Comer Fora [App, aproximado com cores oficiais]

`gradient-hero: linear-gradient(120deg, #EA1D2C 0%, #DA5D69 100%)`. Uso exclusivo no hero do app do cliente e nos cartões de categoria de benefício.

### 2.5 Contraste verificado (WCAG 2.2)

| Combinação | Razão | Uso permitido |
|---|---|---|
| `grey-800` sobre branco | ~10,6:1 | Qualquer texto |
| `grey-600` sobre branco | ~5,3:1 | Texto secundário de qualquer tamanho |
| `red-deep` sobre branco | ~7,6:1 | Texto vermelho de qualquer tamanho, links |
| Branco sobre `red-dark` | ~8,6:1 | Texto pequeno sobre fundo vermelho |
| `success-700` sobre `success-50` | ~4,9:1 | Selo de benefício |
| `warning-700` sobre branco | ~5,5:1 | Texto de alerta |
| `brand-red` sobre branco | ~4,46:1 | Só texto grande (≥24px regular ou ≥18,66px bold), ícones e componentes (≥3:1) |
| Branco sobre `brand-red` | ~4,46:1 | **Exceção de marca consciente:** rótulo de botão primário e badge curto, sempre com peso 700 e ≥14px. Qualquer outro texto pequeno sobre vermelho usa `red-dark` |
| `grey-400` sobre branco | ~2,6:1 | **Nunca texto.** Só borda, divisor ou decoração |

---

## 3. Typography

### 3.1 Famílias

O guia define **Sul Sans** (Light, Regular, Medium, Bold) como fonte principal e **Vinyl OT** (Regular, Oblique) para destaques em caixa alta, usada com menos frequência [Guia]. Ambas são licenciadas e não podem ser servidas livremente na web, então o protótipo usa substitutas abertas (OFL), carregadas com `next/font/google`:

| Papel | Fonte da marca | Substituta no protótipo | Fallback |
|---|---|---|---|
| Interface e texto | Sul Sans | **DM Sans** (300, 400, 500, 600, 700) | `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif` |
| Destaque promocional | Vinyl OT | **Barlow Condensed** (600, 700 e itálico 700) | `"Arial Narrow", sans-serif` |

Se o avaliador perguntar: a troca é deliberada, por licença. A substituta preserva o caráter: sans geométrica-humanista para Sul Sans, condensada em caixa alta para Vinyl.

### 3.2 Escala tipográfica

| Token | Tamanho | Peso | Line-height | Uso |
|---|---|---|---|---|
| `text-caption` | 12px | 500 | 16px | Metadados, "0,3 km", rótulos de gráfico |
| `text-label` | 14px | 500 | 20px | Chips, filtros, navegação inferior, rótulos de campo |
| `text-body-sm` | 14px | 400 | 20px | Texto secundário, cozinha do restaurante |
| `text-body` | 16px | 400 | 24px | Texto corrido, texto do convite |
| `text-body-strong` | 16px | 600 | 24px | Destaque em linha, rótulo de botão (700 no primário) |
| `text-title-sm` | 18px | 600 | 24px | Nome do restaurante no card |
| `text-title` | 20px | 700 | 28px | Título de seção ("Perto de você") |
| `text-headline` | 24px | 700 | 32px | Título de página |
| `text-display` | 32px | 300 + 700 | 38px | Hero. Pode misturar peso 300 e 700 na mesma frase, como no app ("Junte selos e ganhe / **recompensas**") |
| `text-kpi` | 32px | 700 | 36px | Números de KPI no painel (`tabular-nums`) |
| `text-promo` | 28–40px | 700 (Barlow Condensed) | 1.0 | "2 POR 1", "CONVITE". Caixa alta, `letter-spacing: 0.01em`. **No máximo um por tela** |

### 3.3 Regras de escrita da marca [Guia]

- O nome se escreve **iFood** ou **iFOOD**. Nunca "ifood", "Ifood" ou "IFOOD".
- Na assinatura não se usa vírgula; no texto, sim.

---

## 4. Components

Estados obrigatórios para todo componente interativo: default, hover, focus-visible, active/pressed, disabled e loading, além de empty e error quando houver dados.

**Exceções do anel de foco** (o padrão é 2px `grey-800` com offset de 2px, em `globals.css`): sobre `grey-800` (seletor da `PrototypeRibbon`) e sobre o `gradient-hero` (botões redondos do `HeroComerFora`), o anel é branco, porque o `grey-800` fica abaixo de 3:1 sobre vermelho. Na `BottomNav`, o anel é interno (offset negativo), porque a moldura do celular corta o que passa da borda.

### 4.1 Compartilhados

| Componente | Propósito | Variantes e especificação |
|---|---|---|
| `Button` | Ações | **primary**: `brand-red` pill, texto branco 16/700, altura 48, hover/pressed `red-dark`. **secondary**: branco, borda `grey-200`, texto `grey-800`. **dark**: `black` pill, texto branco (como "Reservar"). **ghost**: texto `red-deep`. **destructive**: borda e texto `red-deep`. Ícone opcional à esquerda (Lucide 20px). Um único primário por tela |
| `Input` / `Select` | Entrada de dados | Altura 48, raio 12, borda `grey-200`, foco com anel de 2px `grey-800` e offset 2px, erro com borda e texto `red-deep` mais ícone |
| `Chip` (filtro) | Filtrar e ordenar | Pill, altura 40, borda `grey-200`, texto `text-label`. Selecionado: fundo `grey-800`, texto branco. Implementado como `ChipGroup` (`components/ui/ChipGroup.tsx`): rádios nativos dentro de `fieldset` com legenda, altura mínima de 44 para o alvo de toque |
| `RangeField` (novo) | Escolher um número num intervalo | `input type="range"` nativo com `accent-brand-red`, rótulo `text-label` e valor formatado (`output`) visíveis, mínimo e máximo em `text-caption grey-600`, altura de toque 44, `aria-valuetext` com o valor formatado ("3 km") |
| `InlineError` (novo) | Erro curto junto do campo ou da ação | Texto `red-deep` `text-body-sm` com ícone de alerta 16px, `role="alert"`. Nunca só cor |
| `BenefitTag` | Mostrar o benefício | Pill, fundo `success-50`, texto `success-700` 14/600, ícone 16px à esquerda. Textos padrão: "Leve 2, pague 1", "Ganhe cortesia", "R$ 10 no local", "10% de cashback" |
| `Badge` | Novidade e status curto | "Novo": pill `brand-red`, texto branco 12/700. Status: fundo claro semântico mais texto escuro do mesmo tom (`neutral`, `info`, `warning`; verde fica reservado ao `BenefitTag`) |
| `Toast` | Retorno rápido | Fundo `grey-800`, texto branco, 4 segundos, `aria-live="polite"`. Prop `position`: `bottom` (padrão) ou `aboveNav`, usada no app do cliente para não cobrir a `BottomNav` |
| `Sheet` / `Modal` | Ações focadas | Bottom sheet no mobile (raio 24 no topo), dialog centralizado no desktop. Foco preso dentro, Esc fecha. `Modal` (`components/ui/Modal.tsx`) usa o `<dialog>` nativo com `showModal()`; fundo `grey-800` a 60%, `shadow-lg`, botão fechar de 44px com `aria-label`. Prop `placement`: `responsive` (padrão; sheet abaixo de lg, dialog a partir de lg) ou `sheet` (sempre bottom sheet com a largura do app do cliente, `max-w-phone`, subindo da base em `slow`), usada no lado do cliente |
| `Skeleton` | Carregamento | Blocos `grey-100` com pulso suave |
| `ProgressBar` (novo) | Progresso de uma tarefa | Trilho `grey-100` de 8px, preenchimento `brand-red`, `role="progressbar"` com `aria-valuenow`/`aria-valuemax`. Sem total conhecido, pulsa como indeterminada. O texto do progresso fica fora da barra, em região `aria-live` |
| `EmptyState` | Sem dados | Caixa com borda `grey-200`, raio 24, texto `grey-600` centralizado e ação sugerida (padrão do app: "Ao fazer check-in, suas visitas serão registradas aqui"). Variante `tone="error"`: ícone `red-deep`, `role="alert"` e ação de recuperação ("Tentar de novo"), usada nos estados de erro. Prop `headingLevel` (`p` padrão; `h1` quando o estado ocupa a tela inteira, como em erro e "não encontrado") |
| `BrandLogo` | Logotipo e símbolo do iFood | Props `variant` (`logo`, `symbol`) e `tone` (`red`, `white`, `current`), altura mínima de 28px, área de respiro embutida, `alt="iFood"`. Usa só os arquivos de `public/brand/` (Seção 1.1) |
| `PrototypeRibbon` | Honestidade da demo | Faixa fixa no topo, fundo `grey-800`, texto branco 12/500: "Protótipo · dados fictícios". Traz o seletor **Restaurante \| Cliente**. **Obrigatória em todas as telas** |
| `DemoGuide` | Guiar o avaliador | Card recolhível (`details` nativo, aberto por padrão, `summary` de 44px) "Como testar em 5 passos": criar campanha → gerar convites → aprovar e enviar → virar cliente e fazer check-in → ver resultado. Cada passo com número, título, frase e link direto para a etapa (o id da campanha ao vivo vem do banco; regra pura em `lib/rules/demoSteps.ts`). Estado em ícone e texto: `Badge` "Feito" (`neutral`) e "Próximo" (`info`), marcador `grey-800` com check ou `brand-red` com o número. Variante `full` (página `/`): o link do próximo passo é o único primary da tela. Variante `compact` (ao lado da moldura do celular, lg+): sem descrição e sem primary |
| `RestaurantLogo` | Identidade fictícia | Monograma (iniciais) num quadrado com raio 16, fundo de uma cor secundária da paleta e borda branca de 2px quando sobre imagem |
| `FoodImage` | Imagem de comida | Placeholder ilustrado: fundo `cream-100` ou `peach` com ícone Lucide da cozinha. Nunca foto real |

### 4.2 Cliente (simulação do app)

| Componente | Propósito | Especificação |
|---|---|---|
| `HeroComerFora` | Topo da página do Comer Fora | `gradient-hero`, cantos inferiores com raio 24, `BrandLogo` sorriso branco + "Comer Fora", título `text-display` branco, botões redondos de 48px (voltar, mapa, perfil) com fundo branco a 85% |
| `JourneyStrip` | "Acompanhe sua jornada" | Faixa `pink-light` com texto `grey-800` e chevron |
| `SearchPill` | Busca | Pill `grey-100`, altura 56, ícone de lupa |
| `BenefitCategoryCard` | Atalho por tipo de benefício | 140×180, raio 20, `gradient-hero`, título branco 20/700, ilustração na base |
| `RestaurantCard` | Restaurante em grade de 2 colunas | Imagem com raio 24 e proporção 4:5, `RestaurantLogo` 56px sobreposto no canto inferior esquerdo; nome `text-title-sm`; cozinha `text-body-sm grey-600`; status (`warning-700` se fecha em breve, "Fechado" em `grey-600` 600) · distância; `BenefitTag` |
| `InviteCard` (novo) | O convite da Ponte | Card branco, borda 1px `grey-200`, faixa superior fina `brand-red`. Cabeçalho "Convite de {restaurante}", texto do convite em `text-body`, `BenefitTag`, validade em `text-caption grey-600`, CTA primário "Salvar benefício". O texto **nunca** cita frequência, dia ou horário de pedidos |
| `OrderHistoryItem` + `PostOrderInvite` | Convite no histórico de pedidos | Item de pedido de delivery com o `InviteCard` compacto logo abaixo: "Que tal conhecer o salão?" |
| `CheckinSheet` | Check-in no salão | Sheet com campo "Palavra do dia", botão primário "Fazer check-in"; sucesso com selo animado e mensagem; erro inline em `red-deep` com instrução |
| `ProfileStats` | Perfil do Comer Fora | Três contadores (Visitas, Reservas, Avaliações) em `text-headline`, rótulo `grey-600`; seção "Seus restaurantes" |
| `BottomNav` | Navegação do app | 4 itens (Início, Busca, Pedidos, Perfil), ícones de 24px, ativo em `black` 600, inativo `grey-600`. Fixo na base da moldura. Na demo, "Busca" leva à seção "Perto de você" do início |
| `PhoneFrame` (novo) | Moldura do app do cliente | Abaixo de md: tela cheia branca. A partir de md: celular de 430px (`max-w-phone`) centralizado sobre `cream-50`, raio 24, `shadow-lg`, altura mínima de 800px. Sem rolagem interna (`overflow-clip`), para a `BottomNav` grudar na base da janela. Prop `aside`: a partir de lg, o `DemoGuide` compacto (320px, sticky) fica ao lado do celular |
| `ProfileCard` (novo) | Escolher perfil em `/cliente` | Card-link com borda `grey-200`, raio 16: avatar `grey-100` com ícone, apelido `text-title-sm`, "Mora a 1,2 km · Pede {prato}" em `text-body-sm grey-600` e `Badge` da etiqueta com ícone ("Tem convite" `info`, "Grupo de comparação" e "Fora da campanha" `neutral`; "Convite antigo" `warning`, com ícone de histórico, para convite de uma campanha enviada antes da atual, com chip próprio só quando existe). Lista filtrada por `ChipGroup` com a contagem de cada etiqueta, 12 por vez com "Mostrar mais" |
| `DemoNote` (novo) | Explicar a demo dentro do app | `InfoCallout` com ícone de frasco e título "Na demo". Fala com o avaliador (grupo do perfil, palavra do dia), nunca com o cliente final |
| `RestaurantHeader` (novo) | Topo da página do restaurante | `FoodImage` 16:9 com raio 24 embaixo, `RestaurantLogo` de 64px sobreposto, nome em `text-headline`, "cozinha · bairro · distância" em `text-body-sm grey-600` |

### 4.3 Restaurante (painel)

| Componente | Propósito | Especificação |
|---|---|---|
| `PartnerShell` | Estrutura do painel | Sidebar branca de 240px com `BrandLogo` vermelho de 28px + "Portal do Parceiro"; conteúdo sobre `cream-50` |
| `KpiTile` | Números-chave | Card branco, raio 16, `shadow-sm`; valor `text-kpi`, rótulo `text-body-sm grey-600`, variação com seta e cor semântica mais texto. Usado dentro de `<dl>` (o rótulo é `dt`). Prop `emphasis` para o número principal da tela (ex.: "Visitas a mais por causa do convite"): faixa `brand-red` no topo e rótulo `grey-800` 600 |
| `DataTable` | Base de clientes fictícios | Cabeçalho `text-label grey-600`, linhas de 48px, zebra opcional `grey-100`, ordenação acessível |
| `SegmentBuilder` | Montar o segmento | Filtros (distância, pedidos/mês, já visitou) com contador ao vivo: "{n} clientes neste segmento". Distância e pedidos em `RangeField`, turno em `ChipGroup`; "já visitou" é uma regra fixa mostrada em texto. Contador em `text-kpi` sobre `cream-50`, `aria-live="polite"`, fade `fast` ao mudar. Aviso de excluídos (R4) em `InfoCallout tone="warning"` |
| `BenefitPicker` | Escolher o benefício | Cards de rádio com os tipos reais: Leve 2 pague 1, Cortesia (sobremesa, entrada ou bebida), Desconto no local (R$), Cashback (%). Selecionado: borda e anel `grey-800` mais círculo com check (nunca só cor). O detalhe do tipo escolhido aparece abaixo em `ChipGroup`. Campo "Custo por resgate" (R$, altura 48, raio 12) preenchido com a sugestão e, abaixo, a frase que explica de onde ela veio |
| `ControlSplitBar` | Mostrar teste e comparação | Barra 80/20: "Recebem convite" (`brand-red`) e "Grupo de comparação, não recebe" (`grey-400` com hachura, utilitário `hatch-control` em `globals.css`). Legenda em texto, nunca só cor |
| `InvitePreviewList` | Revisar convites da IA | Lista de amostra (até 6 grupos, os maiores primeiro) em cards com borda `grey-200`: grupo "prato · turno" em `text-title-sm` e o número de clientes; `Badge` "IA" (`info`, ícone Sparkles) ou "Modelo" (`neutral`, ícone FileText); linha de validação com ícone e texto (passou nas 6 checagens / usou o modelo padrão); exemplo preenchido sobre `cream-50` com "Exemplo para {apelido}"; `RegenerateGroupButton` antes do envio |
| `InviteGenerator` (novo) | Gerar convites (R8, R9) | Card branco "Convites" com o botão primary "Gerar convites com IA" (Sparkles), `ProgressBar` com "3 de 8 grupos prontos" e, em erro, `InlineError` + "Tentar de novo". Se a geração foi interrompida, `InfoCallout` `warning` + "Retomar geração" |
| `RegenerateGroupButton` (novo) | Regenerar um grupo (R10) | Botão secondary "Regenerar" (RefreshCw) com loading "Reescrevendo…", `aria-label` com o nome do grupo, `Toast` no sucesso e `InlineError` no erro |
| `SendInvitesPanel` (novo) | Aprovar o envio (R11) | Card branco "Envio" com o botão primary "Aprovar e enviar" (Send) que abre `Modal` "Enviar {n} convites?" ("Essa ação não pode ser desfeita." e o lembrete do grupo de comparação). Depois do envio, mostra enviados, data de envio e validade, e o link "Ver como cliente" |
| `ResultsChart` | Resultado da campanha | Barras lado a lado: taxa de visita do teste (`brand-red`) e da comparação (`grey-400`), com rótulo de valor em cada barra; "Visitas a mais por causa do convite" em destaque `text-kpi`. Implementado como `figure` em card branco: valor em `text-title grey-800` sobre cada barra, nome do grupo com marcador e "17 de 96 clientes" embaixo (tinta de texto, nunca a cor da série); comparação com `hatch-control`; linha de base `grey-400`; barras `aria-hidden`, crescendo da base (`animate-grow-y`, `slow`). O destaque das visitas a mais fica num `KpiTile emphasis` ao lado |
| `InviteFunnel` (novo) | Funil do convite | Card branco "Funil do convite": `ol` com Enviados → Abertos → Benefício salvo → Usados no salão; cada etapa com o número, a parcela dos enviados em `grey-600` e uma barra de 8px `brand-red` sobre trilho `grey-100` (decorativa, `animate-grow-x`, `slow`) |
| `InfoCallout` | Explicar conceitos | Fundo `info-50`, texto `info-700`, ícone de informação. Variante `tone="warning"` (`warning-50` / `warning-700`, ícone de alerta) para avisos suaves, como clientes excluídos do segmento |
| `CampaignStatusBadge` (novo) | Status da campanha | `Badge` com ícone e texto: Rascunho (`warning`), Gerando convites, Pronta pra enviar e Enviada (`info`), Encerrada (`neutral`). `SimulatedBadge`: "Resultado simulado" (`neutral`), obrigatório na campanha do seed |
| `CampaignList` (novo) | Campanhas no painel | Lista de cards brancos com borda `grey-200`, raio 16, `shadow-sm`; status, nome `text-title-sm`, convidados · comparação · data em `text-body-sm grey-600`, `BenefitTag` e chevron. O card inteiro é o link |
| `DailyWordCard` (novo) | Palavra do dia (R20) | Card branco; a palavra em `text-promo` (Barlow Condensed, caixa alta) sobre `cream-100`, o único elemento promocional da tela; frase explicando o uso no check-in; botão secondary "Gerar nova palavra" com `Toast` |
| `PartnerNav` (novo) | Navegação do painel | Parte do `PartnerShell`. Sidebar (lg+): itens de 48px com ícone 20px, ativo em `grey-100` e peso 700. Abaixo de lg: abas roláveis, ativa com sublinhado `brand-red` de 2px. Sempre com `aria-current="page"` |
| `NewCampaignForm` (novo) | Criar campanha | Três seções numeradas (Quem convidar, Benefício, Validade) em cards brancos e um resumo fixo à direita no desktop (no fim da página no mobile) com o total, o `ControlSplitBar`, o custo, o `InfoCallout` do grupo de comparação e o único botão primary "Criar campanha" |

---

## 5. Layout

- **Unidade base:** 4px.
- **Escala de espaçamento:** `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-10` 40 · `space-12` 48 · `space-16` 64.
- **Raios:** `radius-xs` 8 · `radius-sm` 12 (inputs) · `radius-md` 16 (logos, KPIs) · `radius-lg` 20 (cartões de categoria) · `radius-xl` 24 (cards de restaurante, sheets, hero) · `radius-pill` 9999 (botões, chips, selos).
- **Cliente:** container de no máximo 430px, padding lateral de 20px, 32px entre seções, grade de cards com 2 colunas e gap de 12px.
- **Restaurante:** grade de 12 colunas, largura máxima de 1200px, gutters de 24px, sidebar de 240px.
- **Alvos de toque:** mínimo 44×44px; 48px preferido.
- **Densidade:** confortável no Cliente, padrão no Restaurante.

| Breakpoint | Largura mínima | Notas |
|---|---|---|
| `sm` | 360px | Celular pequeno |
| `md` | 768px | Cliente: moldura de celular centralizada sobre `cream-50`. Restaurante: sidebar vira abas no topo |
| `lg` | 1024px | Restaurante com sidebar completa |
| `xl` | 1280px | Conteúdo limitado a 1200px |

---

## 6. Depth

O app é essencialmente plano; profundidade só onde há sobreposição real.

| Token | Valor | Uso |
|---|---|---|
| `shadow-none` | none | Cards do app do cliente (separação por espaço e imagem) |
| `shadow-sm` | `0 1px 2px rgba(63,62,62,0.08)` | Cards do painel (KPI, tabela) |
| `shadow-md` | `0 4px 16px rgba(63,62,62,0.12)` | Sheets, popovers, coachmark |
| `shadow-lg` | `0 12px 32px rgba(63,62,62,0.16)` | Modais, moldura do celular no desktop |

**Ordem de camadas (z-index):** conteúdo 0 · navegação inferior e cabeçalho fixo 100 · dropdown 200 · sheet e modal 300 · toast 400 · `PrototypeRibbon` 500.

---

## 7. Do's and Don'ts

### Do
- Usar `brand-red` como protagonista ("Go Red!"), mas com **um único CTA primário por tela**.
- Mostrar todo benefício como `BenefitTag` verde com ícone e texto curto, nos mesmos termos do app.
- Usar branco no app do cliente e `cream-50` como fundo do painel do restaurante.
- Representar restaurantes fictícios com monograma e imagens de comida com placeholder ilustrado.
- Manter a `PrototypeRibbon` visível em todas as telas.
- Escrever valores como no Brasil: "R$ 10", "0,3 km", "10%", datas "dd/mm".
- Explicar conceitos estatísticos em linguagem simples ("grupo de comparação", "visitas a mais") com tooltip para o termo técnico.

### Don't
- **Não redesenhar, recriar em CSS, recolorir nem distorcer o logotipo.** Use só os arquivos de `public/brand/`, conforme a Seção 1.1 (mínimo de 28px, área de respiro, versão certa para o fundo, sem efeitos).
- Não usar o logo sem a `PrototypeRibbon` na tela.
- Não usar `grey-400` para texto, nem `brand-red` para texto menor que 18,66px bold.
- Não usar o roxo do Clube nem selos de assinatura.
- Não usar sombras pesadas, 3D, glow ou glassmorphism (o guia proíbe efeitos gráficos na marca, e o app é plano).
- Não usar Barlow Condensed em texto corrido, nem mais de um elemento promocional por tela.
- Não usar cor como único indicador (erro, status, teste ou comparação): sempre com texto e/ou ícone.
- Não usar nomes, fotos ou logos de restaurantes reais (inclusive os que aparecem nos prints).
- Não usar emoji como ícone de interface; usar Lucide.
- Não escrever textos que revelem rastreamento ("vimos que você pede toda sexta").

---

## 8. Responsive

**Estratégia:** mobile-first no Cliente, desktop-first no Restaurante.

| Elemento | Mobile (<768) | Tablet (768–1023) | Desktop (≥1024) |
|---|---|---|---|
| App do cliente | Tela cheia | Moldura de celular de 430px centralizada sobre `cream-50` | Igual ao tablet, com o `DemoGuide` ao lado |
| Navegação do painel | Menu no topo em abas roláveis | Abas no topo | Sidebar de 240px |
| Tabelas do painel | Viram lista de cards | Tabela com rolagem horizontal | Tabela completa |
| Sheets e modais | Bottom sheet | Bottom sheet | Dialog centralizado |
| KPIs | 2 por linha | 3 por linha | 4 por linha |

---

## 9. Agent Prompt Guide

**Ao gerar interface para este projeto, o agente deve:**
- Ler este arquivo antes de criar ou alterar qualquer tela ou componente.
- Usar sempre os tokens (variáveis CSS e tema do Tailwind do Apêndice), nunca hex ou px soltos nos componentes.
- Reutilizar os componentes da Seção 4 antes de criar novos. Componente novo entra na Seção 4 junto com o código.
- Tratar a Seção 7 como regras duras.
- Seguir a skill de projeto `comer-fora-ui` (em `.claude/skills/comer-fora-ui/`) a cada tela.

**Invariantes (só mudam se este arquivo mudar):**
- `brand-red` `#EA1D2C` é a única cor de CTA primário.
- Benefício é sempre `BenefitTag` verde.
- A `PrototypeRibbon` está em todas as telas.
- Nenhum dado, nome, foto ou logo real.
- O logotipo só aparece pelo componente `BrandLogo`, com os arquivos de `public/brand/` e as regras da Seção 1.1.
- A interface é em português do Brasil.

**Lacunas conhecidas (perguntar em vez de inventar):**
- Tema escuro não definido: usar só o tema claro.
- As fontes oficiais foram substituídas por DM Sans e Barlow Condensed (ver Seção 3).
- Os valores marcados [App] são aproximados.

---

## 10. Motion

- **Durações:** `fast` 120ms · `base` 200ms · `slow` 300ms.
- **Easing:** padrão `cubic-bezier(0.2, 0, 0, 1)`; entrada `cubic-bezier(0, 0, 0, 1)`; saída `cubic-bezier(0.3, 0, 1, 1)`.
- **Transições de assinatura:**
  - Sheet sobe da base (`slow`, entrada).
  - Check-in confirmado: o selo entra com escala de 0,8 para 1 e opacidade de 0 para 1 (`base`).
  - O contador do segmento atualiza o número com fade (`fast`).
  - Barras do resultado crescem da base (`slow`) na primeira exibição.
- Animar só `transform` e `opacity`.
- **Movimento reduzido:** respeitar `prefers-reduced-motion`, trocando movimento por mudança instantânea ou só de opacidade.

---

## 11. Voice & Tone

**Cliente:** próximo, leve e direto, como o app. Usa "você" e "pra", frases curtas, sentence case e verbos no imperativo nos botões ("Salvar benefício", "Fazer check-in").

**Restaurante:** claro, objetivo e sem jargão. Números sempre acompanhados de uma frase que diz o que significam.

| Use | Evite |
|---|---|
| Comer Fora | dine-in |
| salão | loja física |
| benefício | promo |
| Leve 2, pague 1 (no selo) / 2 por 1 (em título) | 2x1, BOGO |
| check-in | registro de presença |
| grupo de comparação | grupo controle (só em tooltip) |
| visitas a mais por causa do convite | lift (só como termo secundário) |
| clientes de delivery que moram perto | leads, base |
| iFood | ifood, Ifood, IFOOD |

**Microcopy:**
- **Erro:** o que aconteceu e o que fazer. Ex.: "A palavra do dia não confere. Peça ao atendente e tente de novo."
- **Vazio:** explica e sugere a próxima ação.
- **Sucesso:** curto e celebrando. Ex.: "Check-in feito! Seu benefício já vale nesta visita."
- **Convite:** caloroso, cita o restaurante e o benefício, nunca revela rastreamento.

---

## Apêndice — Tokens para Tailwind v4 (`app/globals.css`)

```css
@import "tailwindcss";

@theme {
  /* Fontes (variáveis definidas via next/font no layout) */
  --font-sans: var(--font-dm-sans), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  --font-promo: var(--font-barlow-condensed), "Arial Narrow", sans-serif;

  /* Cores oficiais [Guia] */
  --color-brand-red: #EA1D2C;
  --color-red-deep: #A02331;
  --color-red-dark: #9C050B;
  --color-pink-light: #F7ACB7;
  --color-pink: #DA5D69;
  --color-cream-50: #F5F0EB;
  --color-cream-100: #F5E9DA;
  --color-peach: #FFDEBB;
  --color-apricot: #FED298;
  --color-orange: #FFB761;
  --color-grey-400: #A6A29F;
  --color-grey-800: #3F3E3E;

  /* Derivados / observados */
  --color-grey-600: #6E6A68;
  --color-grey-200: #E6E3E1;
  --color-grey-100: #F2F1F0;
  --color-success-700: #0A7A3B;
  --color-success-50: #E8F6EE;
  --color-warning-700: #8A6100;
  --color-warning-50: #FFF4DC;
  --color-info-700: #1F5FAD;
  --color-info-50: #E8F0FB;

  /* Raios */
  --radius-xs: 8px;
  --radius-sm: 12px;
  --radius-md: 16px;
  --radius-lg: 20px;
  --radius-xl: 24px;

  /* Sombras */
  --shadow-sm: 0 1px 2px rgba(63, 62, 62, 0.08);
  --shadow-md: 0 4px 16px rgba(63, 62, 62, 0.12);
  --shadow-lg: 0 12px 32px rgba(63, 62, 62, 0.16);

  /* Largura do app do cliente (max-w-phone) */
  --container-phone: 430px;

  /* Movimento */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0, 0, 0, 1);
  --ease-exit: cubic-bezier(0.3, 0, 1, 1);
}

:root {
  --gradient-hero: linear-gradient(120deg, #EA1D2C 0%, #DA5D69 100%);
}
```
