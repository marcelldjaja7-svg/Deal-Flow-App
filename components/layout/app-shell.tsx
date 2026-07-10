import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[var(--color-bg-secondary)]">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-primary)] px-6">
          <div className="text-sm text-[var(--color-text-secondary)]">
            Professional pipeline management
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
