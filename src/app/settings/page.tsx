"use client";

import { AppShell } from "@/components/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTasks } from "@/lib/task-store";

export default function SettingsPage() {
  const { user } = useTasks();
  if (!user) return null;

  return (
    <AppShell title="Settings">
      <div className="mx-auto grid max-w-xl gap-4">
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Sample account</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd className="mt-1 font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="mt-1 font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="mt-1 font-medium capitalize">{user.role}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            Account editing is off while this app uses sample data.
          </p>
        </section>
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Appearance</h2>
              <p className="mt-1 text-sm text-muted-foreground">Switch between light and dark mode.</p>
            </div>
            <ThemeToggle />
          </div>
        </section>
      </div>
    </AppShell>
  );
}
