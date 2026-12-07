import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { getDemoProgress } from "@/lib/data/demo";
import { buildDemoSteps, type DemoStep } from "@/lib/rules/demoSteps";

/**
 * Guia da demo (DESIGN.md §4.1): card recolhível (details nativo) com os 5 passos e um link direto para cada
 * etapa. O estado de cada passo aparece com ícone e texto ("Feito", "Próximo"), nunca só com cor.
 * variant="full" (página /): o link do próximo passo é o botão primário da tela.
 * variant="compact" (ao lado do app do cliente): sem primário, porque a tela do app já tem o seu.
 */

type DemoGuideVariant = "full" | "compact";

export async function DemoGuide({ variant = "full" }: { variant?: DemoGuideVariant }) {
  const steps = buildDemoSteps(await getDemoProgress());
  return <DemoGuideView steps={steps} variant={variant} />;
}

function DemoGuideView({ steps, variant }: { steps: DemoStep[]; variant: DemoGuideVariant }) {
  const compact = variant === "compact";
  const doneCount = steps.filter((s) => s.state === "done").length;

  return (
    <details open className="group rounded-xl border border-grey-200 bg-white">
      <summary
        className={`flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl [&::-webkit-details-marker]:hidden ${
          compact ? "px-4 py-3" : "px-5 py-4"
        }`}
      >
        <ListChecks size={20} aria-hidden="true" className="shrink-0 text-grey-600" />
        <span className="min-w-0 flex-1">
          {/* span, não h2: dentro do summary (papel de botão) o leitor de tela ignora títulos */}
          <span className={`block ${compact ? "text-title-sm" : "text-title"} text-grey-800`}>
            Como testar em 5 passos
          </span>
          <span className="block text-body-sm text-grey-600">
            {doneCount === 0 ? "Comece pelo passo 1." : `${doneCount} de 5 feitos.`}
          </span>
        </span>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className="shrink-0 text-grey-600 transition-transform duration-200 ease-standard group-open:rotate-180"
        />
      </summary>

      <ol>
        {steps.map((step) => (
          <StepItem key={step.n} step={step} compact={compact} />
        ))}
      </ol>
    </details>
  );
}

function StepItem({ step, compact }: { step: DemoStep; compact: boolean }) {
  const isCurrent = step.state === "current";
  const isDone = step.state === "done";

  return (
    <li
      aria-current={isCurrent ? "step" : undefined}
      className={`flex gap-3 border-t border-grey-200 ${compact ? "px-4 py-3" : "px-5 py-4 sm:gap-4"}`}
    >
      <StepMarker step={step} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-body-strong text-grey-800">{step.title}</p>
          {isDone && (
            <Badge tone="neutral" icon={Check}>
              Feito
            </Badge>
          )}
          {isCurrent && (
            <Badge tone="info" icon={ArrowRight}>
              Próximo
            </Badge>
          )}
        </div>
        {!compact && <p className="mt-1 text-body-sm text-grey-600">{step.description}</p>}
        {step.hint && !isDone && <p className="mt-1 text-caption text-grey-600">{step.hint}</p>}

        {isCurrent && !compact ? (
          <ButtonLink href={step.href} variant="primary" icon={ArrowRight} className="mt-3">
            {step.cta}
          </ButtonLink>
        ) : (
          <Link
            href={step.href}
            className="-ml-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-body-sm font-semibold text-red-deep underline-offset-4 hover:underline"
          >
            {step.cta}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  );
}

function StepMarker({ step }: { step: DemoStep }) {
  const base = "flex size-8 shrink-0 items-center justify-center rounded-full text-label font-bold";
  if (step.state === "done") {
    return (
      <span className={`${base} bg-grey-800 text-white`}>
        <Check size={16} aria-hidden="true" />
        <span className="sr-only">Passo {step.n}</span>
      </span>
    );
  }
  if (step.state === "current") {
    return (
      <span className={`${base} bg-brand-red text-white`}>
        <span className="sr-only">Passo </span>
        {step.n}
      </span>
    );
  }
  return (
    <span className={`${base} border border-grey-400 text-grey-600`}>
      <span className="sr-only">Passo </span>
      {step.n}
    </span>
  );
}

export function DemoGuideSkeleton({ variant = "full" }: { variant?: DemoGuideVariant }) {
  const compact = variant === "compact";
  return (
    <div role="status" className="rounded-xl border border-grey-200 bg-white">
      <span className="sr-only">Carregando o guia da demo…</span>
      <div className={compact ? "px-4 py-3" : "px-5 py-4"}>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-2 h-4 w-32" />
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={`flex gap-3 border-t border-grey-200 ${compact ? "px-4 py-3" : "px-5 py-4"}`}>
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-5 w-40" />
            {!compact && <Skeleton className="mt-2 h-4 w-full" />}
            <Skeleton className="mt-3 h-4 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
