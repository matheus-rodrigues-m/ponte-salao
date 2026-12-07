import { plural } from "@/lib/format";

/**
 * Barra teste × comparação (DESIGN.md §4.3): "Recebem convite" em brand-red e
 * "Grupo de comparação, não recebe" em grey-400 com hachura. A legenda em texto carrega
 * os números; a barra é decorativa.
 */

type ControlSplitBarProps = {
  testCount: number;
  controlCount: number;
  className?: string;
};

export function ControlSplitBar({ testCount, controlCount, className = "" }: ControlSplitBarProps) {
  const total = testCount + controlCount;
  const testPct = total === 0 ? 80 : Math.round((testCount / total) * 100);
  const controlPct = 100 - testPct;

  return (
    <div className={className}>
      <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        <div className="bg-brand-red transition-[flex-grow] duration-200 ease-standard" style={{ flexGrow: testPct }} />
        <div className="hatch-control transition-[flex-grow] duration-200 ease-standard" style={{ flexGrow: controlPct }} />
      </div>

      <ul className="mt-3 flex flex-col gap-2 text-body-sm text-grey-800">
        <li className="flex items-start gap-2">
          <span aria-hidden="true" className="mt-1 size-3 shrink-0 rounded-full bg-brand-red" />
          <span>
            <strong className="font-semibold">Recebem convite</strong>{" "}
            <span className="text-grey-600">
              · {total > 0 && `${testPct}% · `}{plural(testCount, "cliente", "clientes")}
            </span>
          </span>
        </li>
        <li className="flex items-start gap-2">
          <span aria-hidden="true" className="hatch-control mt-1 size-3 shrink-0 rounded-full" />
          <span>
            <strong className="font-semibold">Grupo de comparação, não recebe</strong>{" "}
            <span className="text-grey-600">
              · {total > 0 && `${controlPct}% · `}{plural(controlCount, "cliente", "clientes")}
            </span>
          </span>
        </li>
      </ul>
    </div>
  );
}
