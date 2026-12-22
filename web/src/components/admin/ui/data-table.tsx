"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/admin/ui/states";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  align?: "left" | "right" | "center";
};

type SortState = { id: string; direction: "asc" | "desc" } | null;

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  initialSort?: SortState;
  caption?: string;
  className?: string;
  rowClassName?: (row: T) => string | undefined;
};

function getAlignClass(align?: "left" | "right" | "center") {
  return align === "right"
    ? "text-right"
    : align === "center"
      ? "text-center"
      : "text-left";
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  emptyTitle,
  emptyDescription,
  emptyAction,
  loading,
  error,
  onRetry,
  selectable,
  selectedIds,
  onSelectionChange,
  initialSort = null,
  caption,
  className,
  rowClassName,
}: DataTableProps<T>) {
  const t = useTranslations("Admin.common");
  const [sort, setSort] = useState<SortState>(initialSort);

  const sortedRows = useMemo(() => {
    if (!sort) {
      return rows;
    }
    const column = columns.find((item) => item.id === sort.id);
    if (!column?.sortValue) {
      return rows;
    }
    return [...rows].sort((a, b) => {
      const first = column.sortValue?.(a) ?? "";
      const second = column.sortValue?.(b) ?? "";
      const result =
        typeof first === "number" && typeof second === "number"
          ? first - second
          : String(first).localeCompare(String(second));
      return sort.direction === "asc" ? result : -result;
    });
  }, [columns, rows, sort]);

  const allSelected =
    selectable && rows.length > 0
      ? rows.every((row) => selectedIds?.has(getRowId(row)))
      : false;
  const someSelected =
    selectable && rows.some((row) => selectedIds?.has(getRowId(row)));

  const toggleAll = () => {
    if (!onSelectionChange) {
      return;
    }
    if (allSelected) {
      onSelectionChange(new Set());
      return;
    }
    onSelectionChange(new Set(rows.map(getRowId)));
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange) {
      return;
    }
    const next = new Set(selectedIds ?? []);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onSelectionChange(next);
  };

  const toggleSort = (column: DataTableColumn<T>) => {
    if (!column.sortable || !column.sortValue) {
      return;
    }
    setSort((current) => {
      if (current?.id !== column.id) {
        return { id: column.id, direction: "asc" };
      }
      if (current.direction === "asc") {
        return { id: column.id, direction: "desc" };
      }
      return null;
    });
  };

  if (loading) {
    return <TableSkeleton columns={Math.min(columns.length + 1, 6)} />;
  }

  if (error) {
    return <ErrorState onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? t("noResults")}
        description={emptyDescription ?? t("noResultsHint")}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[720px] border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-b border-border/70 bg-muted/35">
            {selectable ? (
              <th scope="col" className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label={t("selectAll")}
                  checked={allSelected}
                  ref={(element) => {
                    if (element) {
                      element.indeterminate = Boolean(someSelected && !allSelected);
                    }
                  }}
                  onChange={toggleAll}
                  className="size-3.5 cursor-pointer accent-primary"
                />
              </th>
            ) : null}
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={cn(
                  "px-3 py-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase whitespace-nowrap first:pl-4 last:pr-4",
                  getAlignClass(column.align),
                  column.headerClassName,
                )}
              >
                {column.sortable && column.sortValue ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(column)}
                    className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {column.header}
                    {sort?.id === column.id ? (
                      sort.direction === "asc" ? (
                        <ArrowUpIcon aria-hidden="true" className="size-3" />
                      ) : (
                        <ArrowDownIcon aria-hidden="true" className="size-3" />
                      )
                    ) : (
                      <ArrowUpDownIcon aria-hidden="true" className="size-3 opacity-50" />
                    )}
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => {
            const id = getRowId(row);
            const selected = selectedIds?.has(id) ?? false;
            return (
              <tr
                key={id}
                className={cn(
                  "border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30",
                  selected && "bg-primary/[0.04]",
                  rowClassName?.(row),
                )}
              >
                {selectable ? (
                  <td className="px-3 py-3 align-middle">
                    <input
                      type="checkbox"
                      aria-label={`Select ${id}`}
                      checked={selected}
                      onChange={() => toggleRow(id)}
                      className="size-3.5 cursor-pointer accent-primary"
                    />
                  </td>
                ) : null}
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn(
                      "px-3 py-3 align-middle first:pl-4 last:pr-4",
                      getAlignClass(column.align),
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
