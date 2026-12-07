"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

/**
 * Tabela do painel (DESIGN.md §4.3 e §8).
 * - Cabeçalho text-label grey-600, linhas de 48px, zebra grey-100.
 * - Ordenação acessível: botão no cabeçalho, aria-sort e anúncio em aria-live.
 * - Abaixo de md vira lista de cards; entre md e lg ganha rolagem horizontal.
 * A primeira coluna é o título de cada card no mobile.
 */

export type SortValue = string | number | boolean;
export type SortDirection = "asc" | "desc";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Se definido, a coluna pode ser ordenada por este valor. */
  sortValue?: (row: T) => SortValue;
  align?: "left" | "right";
};

type DataTableProps<T> = {
  /** Descrição da tabela para leitores de tela. */
  caption: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  initialSort?: { key: string; direction: SortDirection };
};

const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

function compare(a: SortValue, b: SortValue) {
  if (typeof a === "string" && typeof b === "string") return collator.compare(a, b);
  return Number(a) - Number(b);
}

export function DataTable<T>({ caption, columns, rows, getRowKey, initialSort }: DataTableProps<T>) {
  const [sort, setSort] = useState(initialSort);

  const sortedRows = useMemo(() => {
    const column = sort && columns.find((c) => c.key === sort.key);
    if (!sort || !column?.sortValue) return rows;
    const get = column.sortValue;
    const factor = sort.direction === "asc" ? 1 : -1;
    // Ordenação estável: empate mantém a ordem original.
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => factor * compare(get(a.row), get(b.row)) || a.index - b.index)
      .map(({ row }) => row);
  }, [rows, columns, sort]);

  const sortedColumn = sort && columns.find((c) => c.key === sort.key);
  const announcement = sortedColumn
    ? `Ordenado por ${sortedColumn.header}, ${sort.direction === "asc" ? "crescente" : "decrescente"}.`
    : "";

  function toggleSort(key: string) {
    setSort((current) =>
      current?.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" },
    );
  }

  const [titleColumn, ...detailColumns] = columns;

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* md+: tabela */}
      <div className="hidden overflow-x-auto rounded-md border border-grey-200 bg-white shadow-sm md:block">
        <table className="w-full min-w-3xl border-collapse">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-grey-200">
              {columns.map((column) => {
                const isSorted = sort?.key === column.key;
                const alignRight = column.align === "right";
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                    className={`h-12 px-4 text-label text-grey-600 ${alignRight ? "text-right" : "text-left"}`}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className={`-mx-2 inline-flex min-h-11 items-center gap-1 rounded-xs px-2 hover:bg-grey-100 hover:text-grey-800 ${
                          isSorted ? "text-grey-800" : ""
                        } ${alignRight ? "flex-row-reverse" : ""}`}
                      >
                        {column.header}
                        {isSorted ? (
                          sort.direction === "asc" ? (
                            <ArrowUp size={16} aria-hidden="true" />
                          ) : (
                            <ArrowDown size={16} aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown size={16} aria-hidden="true" className="opacity-60" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={getRowKey(row)} className="h-12 even:bg-grey-100">
                {columns.map((column, i) => {
                  const Cell = i === 0 ? "th" : "td";
                  return (
                    <Cell
                      key={column.key}
                      scope={i === 0 ? "row" : undefined}
                      className={`px-4 text-body-sm ${i === 0 ? "font-semibold" : ""} ${
                        column.align === "right" ? "text-right tabular-nums" : "text-left"
                      }`}
                    >
                      {column.cell(row)}
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* < md: lista de cards */}
      <ul aria-label={caption} className="flex flex-col gap-3 md:hidden">
        {sortedRows.map((row) => (
          <li key={getRowKey(row)} className="rounded-md border border-grey-200 bg-white p-4 shadow-sm">
            <p className="text-body-strong text-grey-800">{titleColumn.cell(row)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              {detailColumns.map((column) => (
                <div key={column.key} className="flex flex-col gap-0.5">
                  <dt className="text-caption text-grey-600">{column.header}</dt>
                  <dd className="text-body-sm text-grey-800">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
