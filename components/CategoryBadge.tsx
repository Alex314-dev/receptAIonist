import { CATEGORY_META, type CallCategory } from "@/lib/categories";

export function CategoryBadge({ category }: { category: CallCategory | null }) {
  if (!category) {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/20">
        Uncategorized
      </span>
    );
  }
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      {meta.label}
    </span>
  );
}
