import { CATEGORY_META, type CallCategory } from "@/lib/categories";

export function CategoryBadge({ category }: { category: CallCategory | null }) {
  // A call with no analyzed category falls back to the catch-all "Other".
  const meta = CATEGORY_META[category ?? "other"];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      {meta.label}
    </span>
  );
}
