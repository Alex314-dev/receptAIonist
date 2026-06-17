import { readSettings } from "@/lib/settings-store";
import { SettingsForm } from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await readSettings();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Shop name, address, working hours, and pricing. The voice agent reads
          these to callers, so changes take effect on the next call.
        </p>
      </div>
      <SettingsForm initial={settings} />
    </div>
  );
}
