// Single source of truth for the five call categories.
// Shared by API validation, badges, calendar event colors, and charts.

export const CALL_CATEGORIES = [
  "fitting_measurement",
  "alterations",
  "consultation",
  "store_information",
  "order_status",
  "other",
] as const;

export type CallCategory = (typeof CALL_CATEGORIES)[number];

type CategoryMeta = {
  label: string;
  /** Whether a call of this category results in a calendar appointment. */
  bookable: boolean;
  /** Tailwind-friendly hex used for chart segments and calendar events. */
  color: string;
  /** Tailwind classes for inline badges. */
  badge: string;
};

export const CATEGORY_META: Record<CallCategory, CategoryMeta> = {
  fitting_measurement: {
    label: "Fitting & Measurement",
    bookable: true,
    color: "#2563eb", // blue-600
    badge: "bg-blue-100 text-blue-800 ring-blue-600/20",
  },
  alterations: {
    label: "Alterations",
    bookable: true,
    color: "#7c3aed", // violet-600
    badge: "bg-violet-100 text-violet-800 ring-violet-600/20",
  },
  consultation: {
    label: "Consultation",
    bookable: true,
    color: "#0d9488", // teal-600
    badge: "bg-teal-100 text-teal-800 ring-teal-600/20",
  },
  store_information: {
    label: "Store Information",
    bookable: false,
    color: "#d97706", // amber-600
    badge: "bg-amber-100 text-amber-800 ring-amber-600/20",
  },
  order_status: {
    label: "Order Status",
    bookable: false,
    color: "#dc2626", // red-600
    badge: "bg-red-100 text-red-800 ring-red-600/20",
  },
  other: {
    label: "Other",
    bookable: false,
    color: "#6b7280", // gray-500
    badge: "bg-gray-100 text-gray-600 ring-gray-500/20",
  },
};

/** Categories that create a calendar appointment. */
export const BOOKABLE_CATEGORIES = CALL_CATEGORIES.filter(
  (c) => CATEGORY_META[c].bookable,
);

export function isBookable(category: CallCategory): boolean {
  return CATEGORY_META[category].bookable;
}

export function categoryLabel(category: CallCategory): string {
  return CATEGORY_META[category].label;
}
