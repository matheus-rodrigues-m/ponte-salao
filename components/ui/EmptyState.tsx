import { CircleAlert, Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Estado vazio (DESIGN.md §4.1): caixa com borda grey-200, raio 24, texto grey-600 centralizado
 * e ação sugerida. tone="error" reaproveita o mesmo formato para falhas, com ícone red-deep e role="alert".
 */

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  tone?: "neutral" | "error";
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  tone = "neutral",
  className = "",
}: EmptyStateProps) {
  const isError = tone === "error";
  const Icon = icon ?? (isError ? CircleAlert : Inbox);

  return (
    <div
      role={isError ? "alert" : undefined}
      className={`flex flex-col items-center gap-3 rounded-xl border border-grey-200 bg-white px-6 py-10 text-center ${className}`}
    >
      <Icon size={32} aria-hidden="true" className={isError ? "text-red-deep" : "text-grey-600"} />
      <p className="text-title-sm text-grey-800">{title}</p>
      {description && <p className="max-w-md text-body-sm text-grey-600">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
