"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { CATEGORY_META, type CallCategory } from "@/lib/categories";

type Datum = { category: CallCategory; count: number };

export function CategoryPieChart({ data }: { data: Datum[] }) {
  if (data.length === 0) {
    return <EmptyChart />;
  }

  const chartData = data.map((d) => ({
    name: CATEGORY_META[d.category].label,
    value: d.count,
    color: CATEGORY_META[d.category].color,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={100}
          label={(entry: { value?: number }) => String(entry.value ?? "")}
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">
      No calls this month.
    </div>
  );
}
