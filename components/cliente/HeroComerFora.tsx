import Link from "next/link";
import { ArrowLeftRight, UserRound } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

/**
 * Topo do Comer Fora (DESIGN.md §4.2): gradient-hero, cantos inferiores com raio 24,
 * sorriso branco + "Comer Fora", título text-display branco e botões redondos de 48px com fundo branco a 85%.
 * Texto branco sobre o gradiente só em tamanho grande (≥20px bold), por contraste (DESIGN.md §2.5).
 */

const ROUND =
  "inline-flex size-12 items-center justify-center rounded-full bg-white/85 text-grey-800 " +
  "transition-colors duration-120 ease-standard hover:bg-white focus-visible:outline-white";

export function HeroComerFora({ customerId, nickname }: { customerId: string; nickname: string }) {
  return (
    <header className="rounded-b-xl bg-(image:--gradient-hero) px-5 pt-4 pb-8 text-white">
      <div className="flex items-center justify-between">
        <Link href="/cliente" aria-label="Trocar de perfil" className={ROUND}>
          <ArrowLeftRight size={20} aria-hidden="true" />
        </Link>
        <p className="flex items-center text-title">
          <BrandLogo variant="symbol" tone="white" height={28} />
          Comer Fora
        </p>
        <Link href={`/cliente/${customerId}/perfil`} aria-label="Ver meu perfil" className={ROUND}>
          <UserRound size={20} aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-6 text-title">Olá, {nickname}</p>
      <h1 className="mt-1 text-display">
        Comer bem, <strong className="font-bold">pertinho de você</strong>
      </h1>
    </header>
  );
}
