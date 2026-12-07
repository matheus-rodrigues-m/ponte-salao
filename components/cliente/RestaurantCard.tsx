import Link from "next/link";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { FoodImage } from "@/components/ui/FoodImage";
import { RestaurantLogo } from "@/components/ui/RestaurantLogo";
import type { BenefitType } from "@/lib/db/types";
import type { MonogramTone } from "@/lib/data/nearby";
import { formatKm } from "@/lib/format";

/**
 * Restaurante em grade de 2 colunas (DESIGN.md §4.2): imagem com raio 24 e proporção 4:5,
 * RestaurantLogo 56px sobreposto no canto inferior esquerdo, nome, cozinha, status · distância e BenefitTag.
 * Sem `href`, o card é só vitrine (restaurantes fictícios da demo).
 */

const STATUS_STYLE = {
  open: "text-grey-600",
  closingSoon: "text-warning-700",
  closed: "font-semibold text-grey-600",
} as const;

type RestaurantCardProps = {
  name: string;
  cuisine: string;
  distanceKm: number;
  status: { text: string; tone: keyof typeof STATUS_STYLE };
  benefit?: { type: BenefitType; label: string };
  tone: MonogramTone;
  href?: string;
};

export function RestaurantCard({ name, cuisine, distanceKm, status, benefit, tone, href }: RestaurantCardProps) {
  const body = (
    <>
      <div className="relative">
        <FoodImage cuisine={cuisine} tone={tone === "peach" ? "cream-100" : "peach"} className="aspect-4/5 rounded-xl" />
        <RestaurantLogo name={name} tone={tone} overImage className="absolute bottom-2 left-2" />
      </div>
      <p className="mt-2 text-title-sm text-grey-800">{name}</p>
      <p className="text-body-sm text-grey-600">{cuisine}</p>
      <p className="text-body-sm">
        <span className={STATUS_STYLE[status.tone]}>{status.text}</span>
        <span className="text-grey-600"> · {formatKm(distanceKm)}</span>
      </p>
      {benefit && <BenefitTag type={benefit.type} label={benefit.label} className="mt-2" />}
    </>
  );

  if (!href) return <div className="flex flex-col">{body}</div>;
  return (
    <Link href={href} className="flex flex-col rounded-xl transition-opacity duration-120 ease-standard hover:opacity-90">
      {body}
    </Link>
  );
}
