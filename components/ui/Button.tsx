import Link from "next/link";
import { Loader2, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

/**
 * Botão (DESIGN.md §4.1). Um único `primary` por tela.
 * `Button` para ações; `ButtonLink` para navegação.
 */

export type ButtonVariant = "primary" | "secondary" | "dark" | "ghost" | "destructive";

const BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-body-strong " +
  "transition-colors duration-120 ease-standard select-none " +
  "disabled:cursor-not-allowed aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-red font-bold text-white hover:bg-red-dark active:bg-red-dark " +
    "disabled:bg-grey-200 disabled:text-grey-600 aria-disabled:bg-grey-200 aria-disabled:text-grey-600",
  secondary:
    "border border-grey-200 bg-white text-grey-800 hover:bg-grey-100 active:bg-grey-200 " +
    "disabled:text-grey-600 aria-disabled:text-grey-600",
  dark:
    "bg-black text-white hover:bg-grey-800 active:bg-grey-800 " +
    "disabled:bg-grey-200 disabled:text-grey-600 aria-disabled:bg-grey-200 aria-disabled:text-grey-600",
  ghost:
    "text-red-deep hover:bg-grey-100 active:bg-grey-200 disabled:text-grey-600 aria-disabled:text-grey-600",
  destructive:
    "border border-red-deep bg-white text-red-deep hover:bg-grey-100 active:bg-grey-200 " +
    "disabled:border-grey-200 disabled:text-grey-600 aria-disabled:border-grey-200 aria-disabled:text-grey-600",
};

export function buttonClasses(variant: ButtonVariant = "primary", className = "") {
  return `${BASE} ${VARIANTS[variant]} ${className}`;
}

type CommonProps = {
  variant?: ButtonVariant;
  icon?: LucideIcon;
  children: ReactNode;
};

function Content({ icon: Icon, loading, children }: { icon?: LucideIcon; loading?: boolean; children: ReactNode }) {
  return (
    <>
      {loading ? (
        <Loader2 size={20} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={20} aria-hidden="true" />
      )}
      {children}
    </>
  );
}

type ButtonProps = CommonProps & ComponentProps<"button"> & { loading?: boolean };

export function Button({
  variant = "primary",
  icon,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, className)}
      {...rest}
    >
      <Content icon={icon} loading={loading}>
        {children}
      </Content>
    </button>
  );
}

type ButtonLinkProps = CommonProps & ComponentProps<typeof Link>;

export function ButtonLink({ variant = "primary", icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, className)} {...rest}>
      <Content icon={icon}>{children}</Content>
    </Link>
  );
}
