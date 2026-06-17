import { getAppointments } from "@/lib/data";
import { AppointmentsManager } from "@/components/AppointmentsManager";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const appointments = await getAppointments();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Appointments</h1>
        <p className="mt-1 text-sm text-gray-500">
          All booked appointments (one per day). Edit to change the date,
          category, or customer details, or delete to cancel.
        </p>
      </div>
      <AppointmentsManager appointments={appointments} />
    </div>
  );
}
