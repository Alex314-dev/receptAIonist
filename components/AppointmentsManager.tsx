"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CategoryBadge } from "@/components/CategoryBadge";
import { AppointmentEditModal } from "@/components/AppointmentEditModal";
import { formatDate } from "@/lib/format";
import type { Appointment } from "@/lib/db.types";

export function AppointmentsManager({
  appointments,
}: {
  appointments: Appointment[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function handleDelete(appt: Appointment) {
    const confirmed = window.confirm(
      `Cancel the appointment on ${formatDate(appt.appt_date)}?`,
    );
    if (!confirmed) return;

    setDeletingId(appt.id);
    try {
      const res = await fetch(`/api/appointments/${appt.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        window.alert(body.error ?? "Could not delete the appointment.");
        return;
      }
      startTransition(() => router.refresh());
    } finally {
      setDeletingId(null);
    }
  }

  if (appointments.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        No appointments yet.
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {appointments.map((appt) => (
              <tr key={appt.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                  {formatDate(appt.appt_date)}
                </td>
                <td className="px-4 py-3">
                  <CategoryBadge category={appt.category} />
                </td>
                <td className="px-4 py-3 text-gray-900">
                  {appt.customer_name || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                  {appt.customer_phone || "—"}
                </td>
                <td className="max-w-xs px-4 py-3 text-gray-600">
                  {appt.notes || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(appt)}
                      className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(appt)}
                      disabled={deletingId === appt.id}
                      className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 active:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === appt.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <AppointmentEditModal
          appointment={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            startTransition(() => router.refresh());
          }}
        />
      )}
    </>
  );
}
