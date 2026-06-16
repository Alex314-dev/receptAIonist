"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function MonthPicker({ month }: { month: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    if (!value) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", value);
    router.push(`/?${params.toString()}`);
  }

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <span className="font-medium">Month</span>
      <input
        type="month"
        value={month}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
    </label>
  );
}
