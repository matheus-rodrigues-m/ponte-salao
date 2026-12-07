import { FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { InfoCallout } from "@/components/ui/InfoCallout";

/**
 * Nota para quem avalia a demo, dentro do app simulado (DESIGN.md §4.2).
 * Fica fora da "ficção" do app: sempre começa com "Na demo" e usa o visual do InfoCallout.
 * Nunca é texto voltado ao cliente final.
 */
export function DemoNote({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <InfoCallout icon={FlaskConical} title="Na demo" className={className}>
      {children}
    </InfoCallout>
  );
}
