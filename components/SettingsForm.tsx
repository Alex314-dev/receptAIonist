"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CURRENCIES,
  DAYS,
  PRICED_SERVICES,
  centsToInput,
  inputToCents,
  type Day,
  type DayHours,
  type ShopSettings,
  type WeekHours,
} from "@/lib/settings";

const DEFAULT_OPEN = "09:00";
const DEFAULT_CLOSE = "18:00";

const inputClass =
  "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

export function SettingsForm({ initial }: { initial: ShopSettings }) {
  const router = useRouter();

  const [shopName, setShopName] = useState(initial.shop_name);
  const [address, setAddress] = useState(initial.address);
  const [currency, setCurrency] = useState(initial.currency);
  const [hours, setHours] = useState<WeekHours>(initial.hours);
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(
      PRICED_SERVICES.map((s) => [
        s.key,
        centsToInput(initial[s.field] as number),
      ]),
    ),
  );
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const currentSymbol =
    CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;

  function setDayHours(day: Day, next: DayHours) {
    setHours((prev) => ({ ...prev, [day]: next }));
  }

  function toggleClosed(day: Day, closed: boolean) {
    setDayHours(day, closed ? null : { open: DEFAULT_OPEN, close: DEFAULT_CLOSE });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "saving" });

    const payload = {
      shop_name: shopName.trim(),
      address: address.trim(),
      currency,
      hours,
      price_fitting_cents: inputToCents(prices.fitting),
      price_alterations_cents: inputToCents(prices.alterations),
      price_consultation_cents: inputToCents(prices.consultation),
    };

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Save failed (${res.status})`);
      }
      setStatus({ kind: "saved" });
      router.refresh();
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Save failed",
      });
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-6">
      {/* Shop details */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Shop details</h2>
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-600">
              Name
            </span>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className={`${inputClass} w-full`}
              required
              suppressHydrationWarning
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-600">
              Address
            </span>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              className={`${inputClass} w-full`}
              suppressHydrationWarning
            />
          </label>
        </div>
      </section>

      {/* Working hours */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">
          Working hours
        </h2>
        <div className="space-y-2">
          {DAYS.map(({ key, label }) => {
            const dh = hours[key];
            const closed = dh === null;
            return (
              <div key={key} className="flex flex-wrap items-center gap-3">
                <span className="w-24 text-sm font-medium text-gray-600">
                  {label}
                </span>
                <label className="flex items-center gap-1.5 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={closed}
                    onChange={(e) => toggleClosed(key, e.target.checked)}
                    suppressHydrationWarning
                  />
                  Closed
                </label>
                <input
                  type="time"
                  value={dh?.open ?? ""}
                  disabled={closed}
                  onChange={(e) =>
                    setDayHours(key, {
                      open: e.target.value,
                      close: dh?.close ?? DEFAULT_CLOSE,
                    })
                  }
                  className={`${inputClass} disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400`}
                  suppressHydrationWarning
                />
                <span className="text-sm text-gray-400">to</span>
                <input
                  type="time"
                  value={dh?.close ?? ""}
                  disabled={closed}
                  onChange={(e) =>
                    setDayHours(key, {
                      open: dh?.open ?? DEFAULT_OPEN,
                      close: e.target.value,
                    })
                  }
                  className={`${inputClass} disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400`}
                  suppressHydrationWarning
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Pricing</h2>
        <label className="mb-4 flex items-center gap-2 text-sm font-medium text-gray-600">
          Currency
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className={inputClass}
            suppressHydrationWarning
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>
        </label>
        <div className="space-y-3">
          {PRICED_SERVICES.map((service) => (
            <label key={service.key} className="flex items-center gap-3">
              <span className="w-28 text-sm font-medium text-gray-600">
                {service.label}
              </span>
              <span className="flex items-center">
                <span className="mr-1 text-sm text-gray-500">
                  {currentSymbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={prices[service.key]}
                  onChange={(e) =>
                    setPrices((prev) => ({
                      ...prev,
                      [service.key]: e.target.value,
                    }))
                  }
                  className={`${inputClass} w-32`}
                  suppressHydrationWarning
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={status.kind === "saving"}
          className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60"
        >
          {status.kind === "saving" ? "Saving…" : "Save changes"}
        </button>
        {status.kind === "saved" && (
          <span className="text-sm text-green-600">Saved.</span>
        )}
        {status.kind === "error" && (
          <span className="text-sm text-red-600">{status.message}</span>
        )}
      </div>
    </form>
  );
}
