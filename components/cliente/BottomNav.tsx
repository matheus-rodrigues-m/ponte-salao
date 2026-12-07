"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { House, Receipt, Search, UserRound, type LucideIcon } from "lucide-react";

/**
 * Navegação do app (DESIGN.md §4.2): 4 itens, ícones de 24px, ativo em black 600, inativo grey-600.
 * Fica na base da moldura. "Busca" leva à seção "Perto de você" do início (não há tela de busca na demo).
 */

type Item = { label: string; icon: LucideIcon; path: string; match: (rest: string) => boolean };

const ITEMS: readonly Item[] = [
  { label: "Início", icon: House, path: "", match: (rest) => rest === "" || rest.startsWith("/convites") },
  { label: "Busca", icon: Search, path: "#perto", match: (rest) => rest.startsWith("/restaurante") },
  { label: "Pedidos", icon: Receipt, path: "/pedidos", match: (rest) => rest.startsWith("/pedidos") },
  { label: "Perfil", icon: UserRound, path: "/perfil", match: (rest) => rest.startsWith("/perfil") },
];

const BAR = "sticky bottom-0 z-100 mt-auto border-t border-grey-200 bg-white";

export function BottomNav() {
  const { customerId } = useParams<{ customerId: string }>();
  const pathname = usePathname();
  const base = `/cliente/${customerId}`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";

  return (
    <nav aria-label="Navegação do app" className={BAR}>
      <ul className="grid grid-cols-4">
        {ITEMS.map(({ label, icon: Icon, path, match }) => {
          const active = match(rest);
          return (
            <li key={label}>
              <Link
                href={`${base}${path}`}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-caption focus-visible:-outline-offset-2 ${
                  active ? "font-semibold text-black" : "text-grey-600 hover:text-grey-800"
                }`}
              >
                <Icon size={24} aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Mesmo tamanho da barra, enquanto a rota carrega. */
export function BottomNavPlaceholder() {
  return <div aria-hidden="true" className={`${BAR} min-h-14`} />;
}
