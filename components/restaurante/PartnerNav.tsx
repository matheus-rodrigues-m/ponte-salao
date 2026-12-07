"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, type LucideIcon } from "lucide-react";

/** Navegação do painel: lista vertical na sidebar (lg+) e abas roláveis no topo (abaixo de lg). */

type NavItem = { href: string; label: string; icon: LucideIcon; isActive: (path: string) => boolean };

const ITEMS: NavItem[] = [
  {
    href: "/restaurante",
    label: "Visão geral",
    icon: LayoutDashboard,
    isActive: (p) => p === "/restaurante" || p.startsWith("/restaurante/campanhas"),
  },
  {
    href: "/restaurante/clientes",
    label: "Clientes",
    icon: Users,
    isActive: (p) => p.startsWith("/restaurante/clientes"),
  },
];

/** Lê a rota atual para marcar o item ativo. Fica dentro de <Suspense> (ver PartnerShell). */
export function PartnerNav() {
  return <PartnerNavLinks pathname={usePathname()} />;
}

/** A navegação em si. Sem `pathname` (fallback do Suspense), nenhum item aparece ativo. */
export function PartnerNavLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="Portal do Parceiro">
      <ul className="flex gap-1 overflow-x-auto px-2 py-1 lg:flex-col lg:overflow-visible lg:px-3 lg:py-0">
        {ITEMS.map(({ href, label, icon: Icon, isActive }) => {
          const active = isActive(pathname);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-full px-4 text-label transition-colors duration-120 ease-standard lg:rounded-sm ${
                  active
                    ? "bg-grey-100 font-bold text-grey-800 max-lg:rounded-none max-lg:border-b-2 max-lg:border-brand-red max-lg:bg-transparent"
                    : "text-grey-600 hover:bg-grey-100 hover:text-grey-800"
                }`}
              >
                <Icon size={20} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
