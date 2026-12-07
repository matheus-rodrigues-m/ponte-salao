import type { CampaignStatus } from "@/lib/db/types";

/**
 * Passos do guia da demo (DemoGuide, SPEC.md §3 e §10). Função pura: recebe o estado da demo
 * lido do banco e devolve os 5 passos com o link direto de cada um e qual é o próximo.
 */

export type DemoProgress = {
  /** Campanha criada pelo avaliador mais recente (não é a do seed). */
  live: { id: string; status: CampaignStatus } | null;
  /** Campanha anterior, com resultado simulado. */
  seedCampaignId: string | null;
  /** Convites da campanha ao vivo já usados no salão (check-in feito). */
  liveRedeemedCount: number;
};

export type DemoStepState = "done" | "current" | "todo";

export type DemoStep = {
  n: number;
  title: string;
  description: string;
  href: string;
  /** Texto do link do passo. */
  cta: string;
  state: DemoStepState;
  /** Observação curta quando o passo ainda depende de outro. */
  hint?: string;
};

const GENERATED: CampaignStatus[] = ["ready", "sent", "closed"];
const SENT: CampaignStatus[] = ["sent", "closed"];

/** `progress = null` quando os dados não puderam ser lidos: links fixos, primeiro passo como próximo. */
export function buildDemoSteps(progress: DemoProgress | null): DemoStep[] {
  const live = progress?.live ?? null;
  const campaignHref = live ? `/restaurante/campanhas/${live.id}` : "/restaurante";
  const needsCampaign = live ? undefined : "Crie a campanha no passo 1.";
  const sent = live !== null && SENT.includes(live.status);

  const resultHref = sent
    ? campaignHref
    : progress?.seedCampaignId
      ? `/restaurante/campanhas/${progress.seedCampaignId}`
      : "/restaurante";

  const done = [
    live !== null,
    live !== null && GENERATED.includes(live.status),
    sent,
    sent && (progress?.liveRedeemedCount ?? 0) > 0,
    false,
  ];
  const currentIndex = done.indexOf(false);

  const steps: Omit<DemoStep, "n" | "state">[] = [
    {
      title: "Criar a campanha",
      description: "Como dono do restaurante, escolha quem convidar, o benefício e a validade.",
      href: "/restaurante/campanhas/nova",
      cta: "Criar campanha",
    },
    {
      title: "Gerar os convites com IA",
      description: "A IA escreve um convite por grupo de clientes. O código confere cada texto.",
      href: campaignHref,
      cta: "Gerar convites",
      hint: needsCampaign,
    },
    {
      title: "Aprovar e enviar",
      description: "Revise a amostra e envie. O grupo de comparação não recebe nada.",
      href: campaignHref,
      cta: "Revisar e enviar",
      hint: needsCampaign,
    },
    {
      title: "Virar cliente e fazer check-in",
      description: "Entre como um cliente convidado, salve o benefício e faça check-in com a palavra do dia.",
      href: "/cliente",
      cta: "Escolher um cliente",
      hint: sent ? undefined : "Os convites aparecem depois do envio, no passo 3.",
    },
    {
      title: "Ver o resultado",
      description: "Compare quem recebeu o convite com o grupo de comparação e veja as visitas a mais.",
      href: resultHref,
      cta: "Ver resultado",
      hint: sent ? undefined : "Enquanto isso, veja o resultado simulado da campanha anterior.",
    },
  ];

  return steps.map((step, i) => ({
    ...step,
    n: i + 1,
    state: done[i] ? "done" : i === currentIndex ? "current" : "todo",
  }));
}
