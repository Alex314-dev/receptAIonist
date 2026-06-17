// Single source of truth for editable shop settings (name, address, working
// hours, pricing). Pure data/types/helpers — no filesystem access here so this
// module is safe to import from client components, the API routes, and tests.
// File persistence lives in lib/settings-store.ts.

export const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
] as const;

export type Day = (typeof DAYS)[number]["key"];

/** A day's hours, or `null` when the shop is closed that day. "HH:MM" 24h. */
export type DayHours = { open: string; close: string } | null;

export type WeekHours = Record<Day, DayHours>;

/** The three priced services. `field` points at the cents column on ShopSettings. */
export const PRICED_SERVICES = [
  { key: "fitting", label: "Fittings", field: "price_fitting_cents" },
  { key: "alterations", label: "Alterations", field: "price_alterations_cents" },
  { key: "consultation", label: "Consultation", field: "price_consultation_cents" },
] as const satisfies ReadonlyArray<{
  key: string;
  label: string;
  field: keyof ShopSettings;
}>;

export const CURRENCIES = [
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
  { code: "BGN", symbol: "лв" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [
  CurrencyCode,
  ...CurrencyCode[],
];

export type ShopSettings = {
  shop_name: string;
  address: string;
  currency: string;
  hours: WeekHours;
  price_fitting_cents: number;
  price_alterations_cents: number;
  price_consultation_cents: number;
};

/** Returned when no settings file exists yet; mirrors data/shop-settings.json. */
export const DEFAULT_SETTINGS: ShopSettings = {
  shop_name: "Bespoke & Co. Tailors",
  address:
    "42 Tailor's Row, downtown. Street parking available; paid garage one block north.",
  currency: "USD",
  hours: {
    mon: { open: "09:00", close: "18:00" },
    tue: { open: "09:00", close: "18:00" },
    wed: { open: "09:00", close: "18:00" },
    thu: { open: "09:00", close: "18:00" },
    fri: { open: "09:00", close: "18:00" },
    sat: { open: "09:00", close: "18:00" },
    sun: null,
  },
  price_fitting_cents: 90000,
  price_alterations_cents: 2500,
  price_consultation_cents: 0,
};

// --- price helpers ---------------------------------------------------------

/** 90000 -> "900.00" (for a numeric form input). */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** "900.00" -> 90000; "25.5" -> 2550. Returns 0 for blank/invalid input. */
export function inputToCents(input: string): number {
  const value = Number.parseFloat(input);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

function currencySymbol(currency: string): string {
  return CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;
}

/** 90000, "USD" -> "$900.00". */
export function formatPrice(cents: number, currency: string): string {
  return `${currencySymbol(currency)}${centsToInput(cents)}`;
}

// --- agent-facing description ----------------------------------------------

function to12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h < 12 ? "am" : "pm";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12}${period}` : `${hour12}:${String(m).padStart(2, "0")}${period}`;
}

/** Human-readable per-day hours, e.g. "Monday: 9am–6pm" / "Sunday: closed". */
function describeHours(hours: WeekHours): string {
  return DAYS.map(({ key, label }) => {
    const h = hours[key];
    return h ? `${label}: ${to12h(h.open)}–${to12h(h.close)}` : `${label}: closed`;
  }).join("; ");
}

/**
 * Speakable shop details for the Retell `get_shop_info` custom function. Returns
 * plain strings the voice agent can read aloud.
 */
export function describeForAgent(settings: ShopSettings): {
  shop_name: string;
  address: string;
  hours: string;
  pricing: string;
} {
  const pricing = PRICED_SERVICES.map(
    ({ label, field }) =>
      `${label}: ${formatPrice(settings[field] as number, settings.currency)}`,
  ).join("; ");

  return {
    shop_name: settings.shop_name,
    address: settings.address,
    hours: describeHours(settings.hours),
    pricing,
  };
}
