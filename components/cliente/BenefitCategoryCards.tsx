import Link from "next/link";
import { Coins, Gift, Ticket, Utensils, type LucideIcon } from "lucide-react";

/**
 * Atalhos por tipo de benefício (DESIGN.md §4.2): 140×180, raio 20, gradient-hero,
 * título branco 20/700 e ilustração na base. Na demo, levam à lista "Perto de você".
 */

const CATEGORIES: readonly { title: string; icon: LucideIcon }[] = [
  { title: "2 por 1", icon: Utensils },
  { title: "Cortesia da casa", icon: Gift },
  { title: "Desconto no local", icon: Ticket },
  { title: "Cashback", icon: Coins },
];

export function BenefitCategoryCards({ href }: { href: string }) {
  return (
    <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1">
      {CATEGORIES.map(({ title, icon: Icon }) => (
        <li key={title} className="shrink-0 snap-start">
          <Link
            href={href}
            className="flex h-45 w-35 flex-col justify-between rounded-lg bg-(image:--gradient-hero) p-4 text-white transition-opacity duration-120 ease-standard hover:opacity-90 focus-visible:outline-grey-800"
          >
            <span className="text-title">{title}</span>
            <Icon size={48} strokeWidth={1.5} aria-hidden="true" className="self-end opacity-90" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
