import { CookingPot, Croissant, Fish, Pizza, UtensilsCrossed, type LucideIcon } from "lucide-react";

/**
 * Imagem de comida (DESIGN.md §1.2 e §4.1): placeholder ilustrado, fundo cream-100 ou peach
 * com o ícone da cozinha. Nunca foto real. Decorativa: o nome do restaurante está no texto ao lado.
 */

const ICONS: Record<string, LucideIcon> = {
  Italiana: Pizza,
  Brasileira: CookingPot,
  Japonesa: Fish,
  Padaria: Croissant,
};

type FoodImageProps = {
  cuisine: string;
  tone?: "cream-100" | "peach";
  className?: string;
};

export function FoodImage({ cuisine, tone = "cream-100", className = "" }: FoodImageProps) {
  const Icon = ICONS[cuisine] ?? UtensilsCrossed;
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center ${tone === "peach" ? "bg-peach" : "bg-cream-100"} ${className}`}
    >
      <Icon size={48} strokeWidth={1.5} className="text-grey-600" />
    </div>
  );
}
