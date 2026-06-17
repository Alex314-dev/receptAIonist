"use client";

import { useEffect, useState } from "react";
import {
  BOOKABLE_CATEGORIES,
  CATEGORY_META,
  type CallCategory,
} from "@/lib/categories";
import { formatDate } from "@/lib/format";
import type { Appointment } from "@/lib/db.types";

type Availability =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available" }
  | { state: "taken" }
  | { state: "error" };

export function AppointmentEditModal({
  appointment,
  onClose,
  onSaved,
}: {
  appointment: Appointment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [date, setDate] = useState(appointment.appt_date);
  const [category, setCategory] = useState<CallCategory>(appointment.category);
  const [customerName, setCustomerName] = useState(
    appointment.customer_name ?? "",
  );
  const [customerPhone, setCustomerPhone] = useState(
    appointment.customer_phone ?? "",
  );
  const [notes, setNotes] = useState(appointment.notes ?? "");

  // Result of the last availability check, tagged with the date it was for so
  // we can tell whether it still applies to the currently entered date.
  const [result, setResult] = useState<{
    date: string;
    status: "available" | "taken" | "error";
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const dateChanged = date !== appointment.appt_date;

  // Live availability check, debounced. Skip when the date is unchanged (the
  // appointment keeps its own day) or empty. State is only set inside the async
  // callback; the displayed state is derived during render below.
  useEffect(() => {
    if (!dateChanged || !date) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ date, exclude: appointment.id });
        const res = await fetch(`/api/appointments/availability?${params}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setResult({ date, status: "error" });
          return;
        }
        const body = await res.json();
        setResult({ date, status: body.available ? "available" : "taken" });
      } catch {
        if (!controller.signal.aborted) setResult({ date, status: "error" });
      }
    }, 300);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [date, dateChanged, appointment.id]);

  // Derive the indicator from the date and the last (date-tagged) result so we
  // never call setState synchronously inside the effect.
  const availability: Availability =
    !dateChanged || !date
      ? { state: "idle" }
      : result && result.date === date
        ? { state: result.status }
        : { state: "checking" };

  const blockedByDate = availability.state === "taken";
  const canSave =
    !saving &&
    !blockedByDate &&
    availability.state !== "checking" &&
    customerName.trim().length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;

    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          category,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));

      if (res.status === 409 && body.reason === "date_taken") {
        setResult({ date, status: "taken" });
        setSaveError(body.message ?? `${formatDate(date)} is already booked.`);
        return;
      }
      if (!res.ok) {
        setSaveError(body.error ?? "Could not save the appointment.");
        return;
      }

      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-lg font-semibold">Edit appointment</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <label
              htmlFor="appt-date"
              className="block font-medium text-gray-700"
            >
              Date
            </label>
            <input
              id="appt-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <DateStatus availability={availability} date={date} />
          </div>

          <div>
            <label
              htmlFor="appt-category"
              className="block font-medium text-gray-700"
            >
              Category
            </label>
            <select
              id="appt-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CallCategory)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {BOOKABLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_META[c].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="appt-name"
              className="block font-medium text-gray-700"
            >
              Customer
            </label>
            <input
              id="appt-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="appt-phone"
              className="block font-medium text-gray-700"
            >
              Phone
            </label>
            <input
              id="appt-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="appt-notes"
              className="block font-medium text-gray-700"
            >
              Notes
            </label>
            <textarea
              id="appt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {saveError && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

function DateStatus({
  availability,
  date,
}: {
  availability: Availability;
  date: string;
}) {
  switch (availability.state) {
    case "checking":
      return (
        <p className="mt-1 text-xs text-gray-500">Checking availability…</p>
      );
    case "available":
      return (
        <p className="mt-1 text-xs text-green-600">
          {formatDate(date)} is available.
        </p>
      );
    case "taken":
      return (
        <p className="mt-1 text-xs font-medium text-amber-700">
          {formatDate(date)} is already booked. Pick another day.
        </p>
      );
    case "error":
      return (
        <p className="mt-1 text-xs text-red-600">
          Couldn’t check availability. Try again.
        </p>
      );
    default:
      return null;
  }
}
