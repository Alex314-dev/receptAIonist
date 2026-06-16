import { getCalls } from "@/lib/data";
import { CallList } from "@/components/CallList";

export const dynamic = "force-dynamic";

export default async function CallsPage() {
  const calls = await getCalls();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Conversations</h1>
        <p className="mt-1 text-sm text-gray-500">
          {calls.length} answered {calls.length === 1 ? "call" : "calls"}. Click a
          row to read the full transcript.
        </p>
      </div>
      <CallList calls={calls} />
    </div>
  );
}
