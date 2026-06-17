import {
  getAppointmentsPage,
  getAppointmentCustomers,
} from "@/lib/data";
import {
  appointmentFilterParams,
  parseAppointmentFilters,
} from "@/lib/appointments";
import { AppointmentsManager } from "@/components/AppointmentsManager";
import { AppointmentFilters } from "@/components/AppointmentFilters";
import { Pagination } from "@/components/Pagination";

export const dynamic = "force-dynamic";

type SearchParams = {
  page?: string;
  sort?: string;
  category?: string;
  customer?: string;
  phone?: string;
  notes?: string;
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseAppointmentFilters(sp);

  const [{ appointments, page, total, totalPages }, customers] =
    await Promise.all([
      getAppointmentsPage(Number(sp.page) || 1, filters),
      getAppointmentCustomers(),
    ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Appointments</h1>
        <p className="mt-1 text-sm text-gray-500">
          {total} {total === 1 ? "appointment" : "appointments"}. Edit to change
          the date, category, or customer details, or delete to cancel.
        </p>
      </div>

      <AppointmentFilters
        key={new URLSearchParams(
          appointmentFilterParams(filters),
        ).toString()}
        defaults={filters}
        customers={customers}
      />

      <AppointmentsManager appointments={appointments} />
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/appointments"
        query={appointmentFilterParams(filters)}
      />
    </div>
  );
}
