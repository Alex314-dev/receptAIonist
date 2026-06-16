// Pure pagination math shared by the data layer and page components.

export type PageInfo = {
  /** Clamped 1-based current page. */
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  /** 0-based inclusive bounds for a Supabase `.range(from, to)` query. */
  from: number;
  to: number;
};

/**
 * Clamps `requestedPage` to the valid range for `total` items and returns the
 * zero-based slice bounds. Always reports at least one page so an empty list
 * still renders as "page 1 of 1".
 */
export function paginate(
  total: number,
  requestedPage: number,
  pageSize: number,
): PageInfo {
  const safeTotal = Math.max(0, Math.floor(total));
  const totalPages = Math.max(1, Math.ceil(safeTotal / pageSize));
  const requested = Math.floor(requestedPage);
  const page = Math.min(
    Math.max(1, Number.isFinite(requested) ? requested : 1),
    totalPages,
  );
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, total: safeTotal, totalPages, from, to };
}
