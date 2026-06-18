"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BOOKABLE_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import type { AppointmentFilters as Filters } from "@/lib/appointments";

// Digits, +, -, (, ), spaces, dots, #, * — all valid in phone numbers
const PHONE_CHARS = /^[0-9+\-() .*#]*$/;

const PATH = "/appointments";
const inputClass =
  "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

/**
 * Filter bar for the Appointments page. An uncontrolled form whose defaults come
 * from the active filters; Apply navigates to `/appointments?…` (dropping empty
 * values and the page param, so results reset to page 1), Clear resets to the
 * unfiltered list. Parent remounts this via a `key` on navigation so the
 * uncontrolled fields stay in sync with the URL.
 */
export function AppointmentFilters({
  defaults,
  customers,
}: {
  defaults: Filters;
  customers: string[];
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(defaults.phone ?? "");
  const [phoneWarning, setPhoneWarning] = useState(false);
  const warningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    if (PHONE_CHARS.test(raw)) {
      setPhone(raw);
      if (warningTimer.current) clearTimeout(warningTimer.current);
      setPhoneWarning(false);
    } else {
      if (warningTimer.current) clearTimeout(warningTimer.current);
      setPhoneWarning(true);
      warningTimer.current = setTimeout(() => setPhoneWarning(false), 2000);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();

    const sort = String(fd.get("sort") ?? "asc");
    if (sort === "desc") params.set("sort", "desc");

    for (const key of ["category", "customer", "phone", "notes"] as const) {
      const value = String(fd.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }

    const qs = params.toString();
    router.push(qs ? `${PATH}?${qs}` : PATH);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 flex flex-wrap items-end gap-4 rounded-lg border border-gray-200 bg-white p-4"
    >
      <Field label="Date order">
        <select name="sort" defaultValue={defaults.sort} className={inputClass}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </Field>

      <Field label="Category">
        <select
          name="category"
          defaultValue={defaults.category ?? ""}
          className={inputClass}
        >
          <option value="">All</option>
          {BOOKABLE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Customer">
        <input
          name="customer"
          list="appt-customers"
          defaultValue={defaults.customer ?? ""}
          placeholder="Any customer"
          className={inputClass}
        />
        <datalist id="appt-customers">
          {customers.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </Field>

      <Field label="Phone">
        <div className="relative">
          <input
            name="phone"
            type="search"
            value={phone}
            onChange={handlePhoneChange}
            placeholder="Search phone"
            className={inputClass}
          />
          {phoneWarning && (
            <span className="absolute left-0 top-full mt-0.5 whitespace-nowrap text-xs text-red-500">
              Only digits, +, -, (, ) allowed
            </span>
          )}
        </div>
      </Field>

      <Field label="Notes">
        <input
          name="notes"
          type="search"
          defaultValue={defaults.notes ?? ""}
          placeholder="Search notes"
          className={inputClass}
        />
      </Field>

      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 active:bg-blue-800"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => router.push(PATH)}
          className="rounded-md border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 active:bg-gray-100"
        >
          Clear
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm text-gray-600">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}
