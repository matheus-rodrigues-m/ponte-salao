# Ponte Delivery → Salão

Protótipo para o case AI Builder do iFood Comer Fora.

O restaurante convida para a primeira visita ao salão os clientes de delivery que moram perto e pedem com frequência. A IA escreve os convites e o dono revisa antes de enviar. Um grupo de comparação sorteado (20% do segmento) não recebe nada, e o painel mostra **quantas visitas o convite gerou a mais** do que aconteceria sem ele.

**Link público:** https://ponte-salao.vercel.app/ (sem login; o guia da página inicial mostra os 5 passos da demo)

## Como rodar localmente

Requer Node 24, um projeto no Supabase e uma chave da API do Gemini.

```bash
npm install
cp .env.example .env.local   # preencha as 4 variáveis
```

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SECRET_KEY` | Chave secreta (só no servidor) |
| `GEMINI_API_KEY` | Chave do Gemini (só no servidor). Sem ela, os convites usam o modelo de reserva |
| `GEMINI_MODEL` | Modelo da linha Flash |

1. Rode `supabase/schema.sql` no SQL Editor do Supabase.
2. Popule os dados fictícios: `npx tsx --env-file=.env.local scripts/seed.ts` (pode rodar de novo; o resultado é sempre o mesmo).
3. `npm run dev` e abra http://localhost:3000.
4. Testes das regras puras: `npm test`.

## Stack

Next.js (App Router, TypeScript) · Tailwind CSS v4 · lucide-react · Supabase (Postgres, acessado só pelo servidor) · Google Gemini via `@google/genai` com saída JSON validada por Zod · Vitest · Vercel.

A IA só escreve o texto do convite. Segmento, sorteio, benefício, validade, check-in e métricas são regras fixas em código (`lib/`), com testes. Todo texto da IA passa por validações; se reprovar duas vezes, entra um modelo de reserva. Toda chamada fica registrada em `ai_logs`.

## O que é simulado

- **Todos os dados são fictícios:** o restaurante "Cantina Nonna Lia", o cardápio e os 300 clientes de delivery. Nenhum dado real.
- **O app do cliente** é uma simulação. Não há login: você escolhe um perfil fictício.
- **O envio do convite** só aparece dentro do protótipo. Não há push, e-mail nem WhatsApp.
- **A palavra do dia** confirma o check-in e faz o papel da equipe do salão.
- **O resultado da campanha anterior** é simulado e rotulado como "resultado simulado". A campanha criada na demo conta só as visitas feitas por quem está testando.
- **Nada se integra** a sistemas reais do iFood.
