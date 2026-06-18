import { getCalls } from "@/lib/data";
import { CallList } from "@/components/CallList";
import { Pagination } from "@/components/Pagination";
import { RefreshButton } from "@/components/RefreshButton";

export const dynamic = "force-dynamic";

export default async function CallsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const { calls, page, total, totalPages } = await getCalls(
    Number(pageParam) || 1,
  );

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Conversations</h1>
          <p className="mt-1 text-sm text-gray-500">
            {total} answered {total === 1 ? "call" : "calls"}. Click a row to
            read the full transcript.
          </p>
        </div>
        <RefreshButton />
      </div>
      <CallList calls={calls} />
      <Pagination page={page} totalPages={totalPages} basePath="/calls" />
    </div>
  );
}
