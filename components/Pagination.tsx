import Link from "next/link";

/**
 * Previous / next page controls for a list paginated via the `page` search
 * param. Renders nothing when everything fits on a single page.
 */
export function Pagination({
  page,
  totalPages,
  basePath = "",
}: {
  page: number;
  totalPages: number;
  basePath?: string;
}) {
  if (totalPages <= 1) return null;

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      className="mt-4 flex items-center justify-between gap-4"
      aria-label="Pagination"
    >
      <PageLink href={`${basePath}?page=${page - 1}`} disabled={!hasPrev}>
        ← Previous
      </PageLink>
      <span className="text-sm text-gray-500">
        Page {page} of {totalPages}
      </span>
      <PageLink href={`${basePath}?page=${page + 1}`} disabled={!hasNext}>
        Next →
      </PageLink>
    </nav>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const base =
    "rounded-md border px-3 py-1.5 text-sm font-medium shadow-sm transition-colors";

  if (disabled) {
    return (
      <span
        aria-disabled
        className={`${base} cursor-not-allowed border-gray-200 bg-gray-50 text-gray-300`}
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={`${base} border-gray-300 bg-white text-gray-700 hover:bg-gray-50`}
    >
      {children}
    </Link>
  );
}
