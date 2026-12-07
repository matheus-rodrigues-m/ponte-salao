/**
 * Perfil do Comer Fora (DESIGN.md §4.2): três contadores (Visitas, Reservas, Avaliações)
 * em text-headline, com rótulo grey-600. Reservas e avaliações ficam fora do MVP (SPEC.md §2) e mostram 0.
 */

const number = new Intl.NumberFormat("pt-BR");

export function ProfileStats({ visits }: { visits: number }) {
  const stats = [
    { label: visits === 1 ? "Visita" : "Visitas", value: visits },
    { label: "Reservas", value: 0 },
    { label: "Avaliações", value: 0 },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x divide-grey-200 rounded-xl border border-grey-200 py-4">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse items-center gap-1 text-center">
          <dt className="text-body-sm text-grey-600">{s.label}</dt>
          <dd className="text-headline tabular-nums text-grey-800">{number.format(s.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
