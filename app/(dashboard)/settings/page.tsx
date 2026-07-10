import { Suspense } from "react";

import { SettingsPage } from "@/components/settings/settings-page";

export default function SettingsRoute() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-[var(--color-text-secondary)]">Loading settings...</div>
      }
    >
      <SettingsPage />
    </Suspense>
  );
}
