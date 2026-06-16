"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Datum = { day: number; count: number };

export function CallsPerDayChart({ data }: { data: Datum[] }) {
  const hasCalls = data.some((d) => d.count > 0);
  if (!hasCalls) {
    return (
      <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">
        No calls this month.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 12 }}
          interval={1}
          tickLine={false}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} />
        <Tooltip
          labelFormatter={(label) => `Day ${label}`}
          formatter={(value) => [value as number, "Calls"]}
        />
        <Bar dataKey="count" fill="#2563eb" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
