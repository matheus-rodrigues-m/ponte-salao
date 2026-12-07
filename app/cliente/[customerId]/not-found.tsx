import { ArrowLeftRight, SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ClientNotFound() {
  return (
    <div className="px-5 py-8">
      <EmptyState
        icon={SearchX}
        headingLevel="h1"
        title="Não achamos esta página"
        description="O perfil ou o convite pode ter saído da demo ao reiniciar. Escolha um perfil de novo."
        action={
          <ButtonLink href="/cliente" variant="secondary" icon={ArrowLeftRight}>
            Escolher outro perfil
          </ButtonLink>
        }
      />
    </div>
  );
}
