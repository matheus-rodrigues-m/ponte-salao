import { ArrowLeft, SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CampaignNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      headingLevel="h1"
      title="Campanha não encontrada"
      description="Ela pode ter sido apagada ao reiniciar a demo. Veja as campanhas que existem na visão geral."
      action={
        <ButtonLink href="/restaurante" variant="secondary" icon={ArrowLeft}>
          Voltar à visão geral
        </ButtonLink>
      }
    />
  );
}
