"use client";

import { useState } from "react";
import { CategoryBadge } from "@/components/CategoryBadge";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { Call } from "@/lib/db.types";

function briefSummary(summary: string | null): string {
  if (!summary) return "No summary available";
  const first = summary.match(/^.+?[.!?](?:\s|$)/)?.[0]?.trim();
  return first ?? summary;
}

export function CallList({ calls }: { calls: Call[] }) {
  if (calls.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
        No calls yet. Once the agent answers a call it will appear here.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {calls.map((call) => (
        <CallRow key={call.id} call={call} />
      ))}
    </ul>
  );
}

function CallRow({ call }: { call: Call }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-gray-50"
      >
        <span
          className={`text-gray-400 transition-transform ${open ? "rotate-90" : ""}`}
          aria-hidden
        >
          ▶
        </span>
        <CategoryBadge category={call.category} />
        <span className="min-w-0 flex-1 truncate text-sm text-gray-700">
          {briefSummary(call.summary)}
        </span>
        <span className="hidden whitespace-nowrap text-sm text-gray-500 sm:block">
          {formatDateTime(call.started_at)}
        </span>
        <span className="w-14 whitespace-nowrap text-right font-mono text-sm text-gray-500">
          {formatDuration(call.duration_sec)}
        </span>
      </button>

      {open && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-4">
          <Transcript call={call} />
        </div>
      )}
    </li>
  );
}

function Transcript({ call }: { call: Call }) {
  if (!call.transcript || call.transcript.length === 0) {
    return <p className="text-sm text-gray-500">No transcript available.</p>;
  }
  return (
    <div className="space-y-2">
      {call.transcript.map((turn, i) => (
        <div
          key={i}
          className={`flex ${turn.role === "agent" ? "justify-start" : "justify-end"}`}
        >
          <div
            className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
              turn.role === "agent"
                ? "bg-white text-gray-800 ring-1 ring-gray-200"
                : "bg-blue-600 text-white"
            }`}
          >
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide opacity-60">
              {turn.role === "agent" ? "Agent" : "Caller"}
            </span>
            {turn.content}
          </div>
        </div>
      ))}
    </div>
  );
}
