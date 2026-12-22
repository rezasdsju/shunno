"use client";

import { useMemo, useState } from "react";

export function usePagination<T>(
  items: T[],
  pageSize = 10,
  resetKey = "",
) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = state.key === resetKey ? state.page : 1;
  const page = Math.min(Math.max(current, 1), pageCount);
  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  return {
    page,
    pageCount,
    pageItems,
    pageSize,
    total: items.length,
    setPage: (next: number) =>
      setState({ page: Math.min(Math.max(next, 1), pageCount), key: resetKey }),
  };
}
