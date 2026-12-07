import type { MonogramTone } from "@/lib/data/nearby";

/**
 * Identidade de restaurante fictício (DESIGN.md §4.1): monograma num quadrado com raio 16,
 * fundo de uma cor secundária da paleta e borda branca de 2px quando sobre imagem.
 */

const TONES: Record<MonogramTone, string> = {
  peach: "bg-peach",
  apricot: "bg-apricot",
  "pink-light": "bg-pink-light",
  "cream-100": "bg-cream-100",
};

const SIZES = {
  md: "size-14 text-title-sm",
  lg: "size-16 text-title",
} as const;

/** "Cantina Nonna Lia" → "NL" (ignora palavras genéricas como "Cantina" e preposições). */
export function monogram(name: string): string {
  const skip = new Set(["cantina", "restaurante", "padaria", "temakeria", "da", "de", "do", "das", "dos", "e"]);
  const words = name.split(/\s+/).filter((w) => w && !skip.has(w.toLocaleLowerCase("pt-BR")));
  const letters = (words.length > 0 ? words : name.split(/\s+/)).slice(0, 2).map((w) => w[0]);
  return letters.join("").toLocaleUpperCase("pt-BR");
}

type RestaurantLogoProps = {
  name: string;
  tone?: MonogramTone;
  size?: keyof typeof SIZES;
  /** Borda branca de 2px quando o logo fica por cima de uma imagem. */
  overImage?: boolean;
  className?: string;
};

export function RestaurantLogo({ name, tone = "peach", size = "md", overImage = false, className = "" }: RestaurantLogoProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-bold text-grey-800 ${TONES[tone]} ${SIZES[size]} ${
        overImage ? "border-2 border-white" : ""
      } ${className}`}
    >
      {monogram(name)}
    </span>
  );
}
