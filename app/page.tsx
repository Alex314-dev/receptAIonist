import { Suspense } from "react";
import { getMonthStats } from "@/lib/data";
import { currentMonth, formatMonthLabel } from "@/lib/format";
import { MonthPicker } from "@/components/MonthPicker";
import { CategoryPieChart } from "@/components/CategoryPieChart";
import { CallsPerDayChart } from "@/components/CallsPerDayChart";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-\d{2}$/;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;
  const month =
    monthParam && MONTH_RE.test(monthParam) ? monthParam : currentMonth();
  const stats = await getMonthStats(month);

  const busiest = stats.byDay.reduce(
    (best, d) => (d.count > best.count ? d : best),
    { day: 0, count: 0 },
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Call statistics for {formatMonthLabel(month)}.
          </p>
        </div>
        <Suspense fallback={null}>
          <MonthPicker month={month} />
        </Suspense>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total calls" value={String(stats.total)} />
        <StatCard
          label="Categories seen"
          value={String(stats.byCategory.length)}
        />
        <StatCard
          label="Busiest day"
          value={busiest.count > 0 ? `Day ${busiest.day}` : "—"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Calls by category">
          <CategoryPieChart data={stats.byCategory} />
        </Card>
        <Card title="Calls per day">
          <CallsPerDayChart data={stats.byDay} />
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-semibold text-gray-700">{title}</h2>
      {children}
    </div>
  );
}
