<div align="center">

# 🍝 Ponte Delivery → Salão

### Quem já ama a sua comida no delivery é o melhor convidado para a primeira visita ao seu salão.

Protótipo para o case **AI Builder · iFood Comer Fora**

<br>

[![Abrir a demo](https://img.shields.io/badge/Abrir_a_demo-ponte--salao.vercel.app-EA1D2C?style=for-the-badge)](https://ponte-salao.vercel.app/)

<br>

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest_183_testes-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

<sub>Protótipo · dados fictícios · sem login · nada se integra a sistemas reais do iFood</sub>

</div>

---

## Sumário

- [O problema](#-o-problema)
- [A solução](#-a-solução)
- [Teste em 5 minutos](#-teste-em-5-minutos)
- [Como a IA é usada (e controlada)](#-como-a-ia-é-usada-e-controlada)
- [Como medimos o resultado](#-como-medimos-o-resultado)
- [Regras de negócio](#-regras-de-negócio)
- [Arquitetura](#-arquitetura)
- [Rodar localmente](#-rodar-localmente)
- [O que é simulado](#-o-que-é-simulado)
- [Como foi construído](#-como-foi-construído)
- [Próximos passos](#-próximos-passos)

---

## 🎯 O problema

O restaurante tem uma base fiel de clientes de **delivery** que moram perto, pedem sempre e **nunca foram ao salão**. Ele não tem um jeito simples de chegar até eles.

E, quando dá um benefício, não sabe responder à pergunta que importa:

> **"Esse desconto trouxe gente nova, ou só paguei para quem viria de qualquer jeito?"**

## 💡 A solução

Uma ponte do delivery para o salão, com a medição embutida desde o primeiro clique.

```mermaid
flowchart TB
    subgraph R1[" "]
        direction LR
        A["<b>1. Segmento</b><br/>moram perto, pedem sempre<br/>e nunca foram ao salão"] --> B["<b>2. Sorteio 80/20</b><br/>20% viram o grupo<br/>de comparação"] --> C["<b>3. IA escreve</b><br/>um convite por<br/>grupo de perfil"]
    end
    subgraph R2[" "]
        direction LR
        D["<b>4. Dono revisa</b><br/>a amostra e<br/>aprova o envio"] --> E["<b>5. Cliente</b><br/>salva o benefício<br/>e faz check-in"] --> F["<b>6. Resultado</b><br/>visitas a mais<br/>por causa do convite"]
    end
    %% Ligar os grupos (e não C → D) mantém cada linha na horizontal.
    R1 --> R2

    classDef step fill:none,stroke:#9E9E9E,stroke-width:1.5px
    classDef ai fill:none,stroke:#EA1D2C,stroke-width:2.5px
    classDef result fill:none,stroke:#1F7A3A,stroke-width:2.5px
    classDef row fill:none,stroke:none
    class A,B,D,E step
    class C ai
    class F result
    class R1,R2 row
```

<sub>Em vermelho, o único passo feito pela IA. Em verde, o que o dono leva para casa.</sub>

| | Para o **dono do restaurante** | Para o **cliente** |
|---|---|---|
| **O que vê** | Segmento com contador ao vivo, benefício, custo por resgate, amostra dos convites e o resultado | Convite no Comer Fora, no histórico de pedidos e na página do restaurante |
| **O que faz** | Cria a campanha, revisa os textos da IA e aprova o envio | Salva o benefício e faz check-in no salão com a palavra do dia |
| **O que ganha** | Sabe **quantas visitas o convite gerou a mais** e quanto custou cada uma | Um motivo concreto para conhecer o salão do restaurante que já gosta |

---

## 🚀 Teste em 5 minutos

Abra **[ponte-salao.vercel.app](https://ponte-salao.vercel.app/)** em qualquer navegador. Não precisa de login: o guia da página inicial acompanha cada passo e marca o que já foi feito.

| # | Papel | Passo | O que observar |
|:-:|---|---|---|
| **1** | Restaurante | **Criar a campanha** | O contador muda a cada filtro. Abaixo de 50 clientes, o botão trava e explica por quê |
| **2** | Restaurante | **Gerar os convites com IA** | Progresso grupo a grupo. Cada exemplo mostra quem escreveu: **IA · Flash Lite**, outro modelo ou **Modelo** (texto padrão) |
| **3** | Restaurante | **Aprovar e enviar** | Confirmação antes de enviar. O grupo de comparação não recebe nada |
| **4** | Cliente | **Virar cliente e fazer check-in** | Escolha um perfil **"Tem convite"**, salve o benefício e use a palavra do dia. O perfil passa a mostrar **1 visita** |
| **5** | Restaurante | **Ver o resultado** | Convidados contra comparação, visitas a mais, funil e custo por visita |

> [!TIP]
> Quer começar do zero? **"Reiniciar demo"**, na visão geral do restaurante, apaga o que foi criado na demo e mantém os dados iniciais.

---

## 🤖 Como a IA é usada (e controlada)

**A IA só escreve texto.** Segmento, sorteio, elegibilidade, benefício, validade, check-in e métricas são regras fixas em código, com testes.

### O que vai para o modelo

Nada pessoal. Só o restaurante, o prato favorito e o turno do **grupo**, o rótulo do benefício e a validade. O apelido do cliente entra depois, pelo código, no lugar de `{apelido}`.

```json
{
  "restaurante": { "nome": "Cantina Nonna Lia", "cozinha": "Italiana", "bairro": "Vila Aurora" },
  "grupo": { "prato_favorito": "Lasanha à bolonhesa", "turno": "jantar" },
  "beneficio_rotulo": "Leve 2, pague 1",
  "validade_dias": 30,
  "tom": "próximo, leve, como o app do iFood"
}
```

### O que o código confere antes de aceitar o texto

| Regra | Verificação |
|:-:|---|
| **V1** | A resposta é um JSON válido no schema (Zod), o mesmo schema pedido ao Gemini |
| **V2** | `{apelido}` e `{beneficio}` aparecem exatamente uma vez cada |
| **V3** | Cita o prato favorito do grupo e o nome do restaurante |
| **V4** | Sem valores em reais, percentuais ou datas: benefício e validade entram pelo código |
| **V5** | Sem frases que soem como rastreamento ("vimos que", "sempre pede", "histórico"…) |
| **V6** | O texto final, já preenchido, tem no máximo 280 caracteres |

### Quando algo dá errado

```mermaid
flowchart TD
    S([Grupo de perfil]) --> M1["gemini-3.5-flash-lite"]
    M1 -- "429 · 5xx · 15 s" --> M2["gemini-3.8-flash"]
    M2 -- "429 · 5xx · 15 s" --> M3["gemini-3.6-flash"]
    M1 & M2 & M3 -- resposta --> V{"V1–V6"}
    V -- passou --> OK(["Texto da IA"])
    V -- "reprovou" --> R["1 nova tentativa<br/>no mesmo modelo,<br/>com o motivo"]
    R -- passou --> OK
    R -- reprovou --> FB(["Modelo padrão"])
    M3 -- "todos falharam" --> W{"algum 429<br/>pediu ≤ 10 s?"}
    W -- sim --> RA["espera o retry-after<br/>e tenta de novo"]
    W -- não --> FB
    RA --> V

    classDef good fill:none,stroke:#1F7A3A,stroke-width:2.5px
    classDef neutral fill:none,stroke:#9E9E9E,stroke-width:1.5px
    class OK good
    class S,M1,M2,M3,V,R,W,RA,FB neutral
```

- **Uma nova tentativa por grupo**, no máximo, e até **3 grupos em paralelo**.
- **Prazo total de 110 s** por geração. Se não couber mais uma chamada inteira, os grupos restantes usam o modelo padrão, e a demo nunca trava.
- **Sem chave do Gemini**, tudo cai no modelo padrão e o fluxo continua.
- **Toda chamada fica em `ai_logs`**: modelo, versão do prompt, entrada, saída, se passou e latência.
- Modelos, tempos e limites ficam em constantes em [`lib/ai/models.ts`](lib/ai/models.ts).

---

## 📊 Como medimos o resultado

Na criação da campanha, **20% do segmento é sorteado como grupo de comparação** e não recebe nada. O sorteio usa uma semente gravada e acontece uma vez só: recarregar a página não muda nada.

$$
\text{Visitas a mais} = \big(\text{taxa de 1ª visita dos convidados} - \text{taxa do grupo de comparação}\big) \times \text{convidados}
$$

**Exemplo, com a campanha anterior do seed (resultado simulado):**

| | Clientes | 1ª visita em 30 dias | Taxa |
|---|:-:|:-:|:-:|
| Convidados | 96 | 17 | **17,7%** |
| Comparação | 24 | 2 | **8,3%** |
| **Diferença** | | | **+9,4 p.p.** |

**→ 9 visitas a mais por causa do convite.** O painel também mostra o funil (enviados → abertos → salvos → usados), o custo por visita a mais e a força do sinal (teste z de duas proporções), em linguagem simples.

---

## 📐 Regras de negócio

Todas estão no [`SPEC.md`](SPEC.md) (R1–R20). As principais:

- **Segmento:** distância, pedidos por mês e turno. Quem já visitou o salão nunca entra.
- **Mínimo de 50 clientes** para criar a campanha: com menos, a comparação não é confiável.
- **Uma campanha ativa por cliente:** quem já está em outra sai do segmento, e o contador mostra quantos.
- **O grupo de comparação nunca vê o convite**, em nenhuma tela.
- **Check-in com a palavra do dia**, sem diferenciar maiúsculas e acentos. O benefício é de **uso único**.
- **Check-in atômico:** dois toques rápidos geram uma visita só. Uma função SQL com trava e índices únicos garante isso.
- **Só a primeira visita** ao restaurante conta no resultado.

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    subgraph Navegador
        UI["Next.js<br/>Server Components"]
    end
    subgraph Vercel["Servidor (Vercel)"]
        SA["Server Actions<br/>e rota de geração"]
        R["lib/<br/>regras puras e testadas"]
    end
    subgraph Externos
        DB[("Supabase<br/>Postgres + RLS")]
        AI["Google Gemini"]
    end
    UI --> SA
    SA --> R
    SA -- "chave secreta" --> DB
    SA -- "chave secreta" --> AI
```

- **Chaves só no servidor:** nenhuma variável `NEXT_PUBLIC_`, e `server-only` em todo acesso a banco e IA.
- **Row Level Security ligado em todas as tabelas**, sem políticas públicas: só o servidor lê e escreve.
- **Operações críticas no banco:** criar campanha com sorteio, enviar convites, check-in e reiniciar a demo são funções SQL, cada uma numa transação.

### Estrutura

```text
app/
├── page.tsx                 # Início da demo, com o guia de 5 passos
├── restaurante/             # Painel do dono: visão geral, clientes, campanhas
├── cliente/                 # App do cliente simulado: início, pedidos, convite, perfil
└── api/campaigns/[id]/generate/   # Geração dos convites, com progresso
components/
├── ui/                      # Componentes base do DESIGN.md
├── restaurante/             # Telas do dono
└── cliente/                 # Telas do cliente
lib/
├── ai/                      # Prompt, validação V1–V6, modelos e tentativas
├── rules/                   # Segmento, sorteio, benefício, check-in
├── metrics/                 # Visitas a mais, funil, teste z
├── data/                    # Leituras do Supabase (só servidor)
└── seed/                    # Dados fictícios determinísticos
supabase/schema.sql          # Tabelas, índices, RLS e funções SQL
scripts/seed.ts              # Popula a demo
```

---

## 💻 Rodar localmente

**Pré-requisitos:** Node 24, um projeto no [Supabase](https://supabase.com) e uma chave da [API do Gemini](https://aistudio.google.com).

```bash
# 1. Dependências
npm install

# 2. Variáveis de ambiente
cp .env.example .env.local
```

| Variável | Para que serve |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SECRET_KEY` | Chave secreta, só no servidor |
| `GEMINI_API_KEY` | Chave do Gemini, só no servidor. Sem ela, os convites usam o modelo padrão |
| `GEMINI_MODEL` | Modelo principal; recomendado: `gemini-3.5-flash-lite` |

```bash
# 3. Banco: rode supabase/schema.sql no SQL Editor do Supabase

# 4. Dados fictícios (pode rodar de novo; o resultado é sempre o mesmo)
npx tsx --env-file=.env.local scripts/seed.ts

# 5. Pronto
npm run dev          # http://localhost:3000
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes das regras puras (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build de produção |

---

## 🎭 O que é simulado

> [!IMPORTANT]
> Este é um protótipo. **Todos os dados são fictícios** e nada se conecta a sistemas reais do iFood.

| Item | Como funciona aqui |
|---|---|
| **Restaurante e clientes** | "Cantina Nonna Lia", na fictícia Vila Aurora, com 12 pratos e 300 clientes de delivery gerados com semente fixa |
| **App do cliente** | Simulado, sem login: você escolhe um perfil fictício |
| **Envio do convite** | Aparece só dentro do protótipo; não há push, e-mail nem WhatsApp |
| **Palavra do dia** | Aparece na tela, no papel do atendente que a informaria no salão |
| **Campanha anterior** | Resultado simulado, rotulado como **"Resultado simulado"** |
| **Campanha da demo** | Conta só as visitas feitas por quem está testando. Na vida real, o resultado é lido depois de 30 dias |

---

## 🛠️ Como foi construído

O protótipo foi construído com o **Claude Code**, em fases curtas e verificáveis:

1. **Descoberta:** 6 propostas comparadas numa matriz ponderada, separando fato de hipótese.
2. **Regras fixas:** [`CLAUDE.md`](CLAUDE.md) (regras), [`SPEC.md`](SPEC.md) (comportamento), [`DESIGN.md`](DESIGN.md) (aparência) e uma skill de interface.
3. **8 fases com marco testável:** cada uma começa com um plano aprovado e termina com build, lint e testes passando.
4. **Prompt versionado:** cada mudança no prompt da IA entra no registro do [`PROMPTS.md`](PROMPTS.md), que conta a evolução da v1 à v2.

---

## 🔭 Próximos passos

Fora do escopo do protótipo, mas no caminho natural do produto:

- Envio real do convite por push, e-mail ou WhatsApp
- Login de verdade e várias lojas por dono
- Reserva de mesa a partir do convite
- Integração com o Portal do Parceiro e o CRM do iFood
- Leitura automática do resultado depois de 30 dias

<br>

<div align="center">
<sub>Feito para o case AI Builder do iFood Comer Fora · dados fictícios</sub>
</div>
