import Image from "next/image";

/**
 * Logotipo e símbolo do iFood (DESIGN.md §1.1 e §4.1).
 * Usa só os arquivos de public/brand/, sem redesenhar nem recolorir.
 */

export const BRAND_MIN_HEIGHT = 28;

type Variant = "logo" | "symbol";
type Tone = "red" | "white" | "current";

const SPECS: Record<Variant, { file: string; ratio: number; clearSpace: number }> = {
  // viewBox 848×460
  logo: { file: "ifood-logo", ratio: 848 / 460, clearSpace: 0.25 },
  // viewBox 24×24
  symbol: { file: "ifood-symbol", ratio: 1, clearSpace: 0.3 },
};

type BrandLogoProps = {
  variant?: Variant;
  tone?: Tone;
  /** Altura da marca em px, sem a área de respiro. Mínimo de 28. */
  height?: number;
  className?: string;
};

export function BrandLogo({
  variant = "logo",
  tone = "red",
  height = BRAND_MIN_HEIGHT,
  className = "",
}: BrandLogoProps) {
  const spec = SPECS[variant];
  const h = Math.max(BRAND_MIN_HEIGHT, height);
  const w = Math.round(h * spec.ratio);

  return (
    <span
      className={`inline-flex shrink-0 ${className}`}
      // Área de respiro embutida, proporcional à altura (DESIGN.md §1.1)
      style={{ padding: Math.round(h * spec.clearSpace) }}
    >
      {tone === "current" ? (
        <span
          role="img"
          aria-label="iFood"
          className="block bg-current"
          style={{
            width: w,
            height: h,
            maskImage: `url(/brand/${spec.file}.svg)`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
          }}
        />
      ) : (
        <Image
          src={`/brand/${spec.file}-${tone}.svg`}
          alt="iFood"
          width={w}
          height={h}
          className="block"
        />
      )}
    </span>
  );
}
