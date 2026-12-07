import Link from "next/link";
import { ChevronRight, Footprints } from "lucide-react";

/** "Acompanhe sua jornada" (DESIGN.md §4.2): faixa pink-light, texto grey-800 e chevron. Leva ao perfil. */
export function JourneyStrip({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center gap-3 rounded-md bg-pink-light px-4 py-3 text-grey-800 transition-opacity duration-120 ease-standard hover:opacity-90"
    >
      <Footprints size={20} aria-hidden="true" className="shrink-0" />
      <span className="flex-1 text-body-strong">Acompanhe sua jornada</span>
      <ChevronRight size={20} aria-hidden="true" className="shrink-0" />
    </Link>
  );
}
