"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { Suspense } from "react";

/**
 * Faixa de honestidade da demo (DESIGN.md §4.1). Obrigatória em todas as telas.
 * Traz o seletor Restaurante | Cliente.
 */

const SIDES = [
  { href: "/restaurante", label: "Restaurante" },
  { href: "/cliente", label: "Cliente" },
] as const;

export function PrototypeRibbon() {
  // usePathname fica dentro de <Suspense>: com Cache Components, rotas dinâmicas exigem isso.
  return (
    <Suspense fallback={<Ribbon pathname="" />}>
      <RibbonWithPathname />
    </Suspense>
  );
}

function RibbonWithPathname() {
  return <Ribbon pathname={usePathname()} />;
}

function Ribbon({ pathname }: { pathname: string }) {
  return (
    <div
      role="region"
      aria-label="Aviso de protótipo"
      className="sticky top-0 z-500 bg-grey-800 text-white"
    >
      <div className="mx-auto flex max-w-300 items-center justify-between gap-2 px-3 py-1 sm:px-4">
        <p className="flex items-center gap-2 whitespace-nowrap text-caption">
          <FlaskConical size={16} aria-hidden="true" className="hidden sm:block" />
          Protótipo · dados fictícios
        </p>

        <nav aria-label="Trocar de lado da demo">
          <ul className="flex sm:gap-1">
            {SIDES.map(({ href, label }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-full px-2 text-label sm:px-4 transition-colors duration-120 ease-standard focus-visible:outline-white ${
                      active
                        ? "bg-white font-bold text-grey-800"
                        : "text-white underline-offset-4 hover:bg-white/15 hover:underline"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
