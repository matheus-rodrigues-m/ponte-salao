import { FoodImage } from "@/components/ui/FoodImage";
import { RestaurantLogo } from "@/components/ui/RestaurantLogo";
import { formatKm } from "@/lib/format";

/**
 * Cabeçalho da página do restaurante no Comer Fora (DESIGN.md §4.2): imagem ilustrada,
 * monograma de 64px sobreposto, nome em text-headline e "cozinha · bairro · distância".
 */
export function RestaurantHeader({
  name,
  cuisine,
  neighborhood,
  distanceKm,
}: {
  name: string;
  cuisine: string;
  neighborhood: string;
  distanceKm: number;
}) {
  return (
    <header>
      <div className="relative">
        <FoodImage cuisine={cuisine} className="aspect-video rounded-b-xl" />
        <RestaurantLogo name={name} tone="peach" size="lg" overImage className="absolute -bottom-8 left-5" />
      </div>
      <div className="px-5 pt-10">
        <h1 className="text-headline text-grey-800">{name}</h1>
        <p className="mt-1 text-body-sm text-grey-600">
          {cuisine} · {neighborhood} · {formatKm(distanceKm)}
        </p>
        <p className="mt-1 text-body-sm text-grey-600">Aberto agora · Salão com mesas</p>
      </div>
    </header>
  );
}
