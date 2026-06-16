"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  dateFnsLocalizer,
  type Event,
  type ToolbarProps,
  Views,
  Navigate,
} from "react-big-calendar";
import { format, parse, startOfWeek, getDay, isToday } from "date-fns";
import { enUS } from "date-fns/locale";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { CATEGORY_META } from "@/lib/categories";
import { CategoryBadge } from "@/components/CategoryBadge";
import { formatDate } from "@/lib/format";
import type { Appointment } from "@/lib/db.types";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: { "en-US": enUS },
});

type ApptEvent = Omit<Event, "resource"> & { resource: Appointment };

function CalendarToolbar({ label, onNavigate }: ToolbarProps<ApptEvent>) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => onNavigate(Navigate.PREVIOUS)}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onNavigate(Navigate.TODAY)}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => onNavigate(Navigate.NEXT)}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100"
        >
          Next
        </button>
      </div>
      <span className="text-base font-semibold text-gray-800">{label}</span>
    </div>
  );
}

export function AppointmentCalendar({
  appointments,
}: {
  appointments: Appointment[];
}) {
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [date, setDate] = useState(() => new Date());

  const events = useMemo<ApptEvent[]>(
    () =>
      appointments.map((appt) => {
        const day = new Date(`${appt.appt_date}T00:00:00`);
        return {
          title: CATEGORY_META[appt.category].label,
          start: day,
          end: day,
          allDay: true,
          resource: appt,
        };
      }),
    [appointments],
  );

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <Calendar<ApptEvent>
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          views={[Views.MONTH]}
          defaultView={Views.MONTH}
          date={date}
          onNavigate={(newDate) => setDate(newDate)}
          popup
          components={{ toolbar: CalendarToolbar }}
          dayPropGetter={(date) =>
            isToday(date)
              ? { style: { backgroundColor: "#eff6ff" } }
              : {}
          }
          onSelectEvent={(event) => setSelected(event.resource)}
          eventPropGetter={(event: ApptEvent) => ({
            style: {
              backgroundColor: CATEGORY_META[event.resource.category].color,
              border: "none",
            },
          })}
        />
      </div>

      {selected && (
        <AppointmentModal
          appointment={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function AppointmentModal({
  appointment,
  onClose,
}: {
  appointment: Appointment;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <CategoryBadge category={appointment.category} />
            <h2 className="mt-2 text-lg font-semibold">
              {formatDate(appointment.appt_date)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <dl className="space-y-3 text-sm">
          <Field label="Customer" value={appointment.customer_name} />
          <Field label="Phone" value={appointment.customer_phone} />
          <Field label="Notes" value={appointment.notes} />
        </dl>

        <p className="mt-4 text-xs text-gray-400">View only</p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="font-medium text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-gray-900">{value || "—"}</dd>
    </div>
  );
}
