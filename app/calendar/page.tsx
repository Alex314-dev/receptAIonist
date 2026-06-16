import { getAppointments } from "@/lib/data";
import { AppointmentCalendar } from "@/components/AppointmentCalendar";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const appointments = await getAppointments();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <p className="mt-1 text-sm text-gray-500">
          Booked appointments (one per day). Click an appointment to view its
          details.
        </p>
      </div>
      <AppointmentCalendar appointments={appointments} />
    </div>
  );
}
