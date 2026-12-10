"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { JiraApiError, jiraCreateUser, type JiraRole } from "@/lib/jira-api";
import { jiraKeys } from "@/lib/jira-queries";
import { useTasks, type User } from "@/lib/task-store";

type FormState = {
  name: string;
  email: string;
  password: string;
  role: JiraRole;
};

const emptyForm: FormState = {
  name: "",
  email: "",
  password: "",
  role: "user",
};

function roleLabel(role: string) {
  return role === "user" ? "Normal user" : "Admin";
}

function UserRow({ person }: { person: User }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar userId={person.id} size="md" showTooltip={false} />
        <div className="min-w-0">
          <p className="truncate font-medium">{person.name}</p>
          <p className="truncate text-xs text-muted-foreground">{person.email}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
          {roleLabel(person.role)}
        </span>
        {person.status ? (
          <span
            className={
              person.status === "active"
                ? "rounded-full bg-done px-2 py-0.5 text-[11px] font-medium text-done-foreground"
                : "rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            }
          >
            {person.status}
          </span>
        ) : null}
      </div>
    </li>
  );
}

export default function UsersPage() {
  const { user, authReady, staff } = useTasks();
  const router = useRouter();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/tasks");
    }
  }, [authReady, router, user]);

  const people = useMemo(
    () =>
      staff
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email)),
    [staff],
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setForm(emptyForm);
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
    }
  }

  if (!authReady) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Checking session…
      </main>
    );
  }

  if (!user || user.role !== "admin") return null;

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;
    if (name.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await jiraCreateUser({
        name,
        email,
        password,
        role: form.role,
      });
      queryClient.setQueryData(jiraKeys.users, (old) => {
        if (!Array.isArray(old)) return [created];
        if (old.some((item) => item.id === created.id)) {
          return old.map((item) => (item.id === created.id ? created : item));
        }
        return [...old, created];
      });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.users });
      handleOpenChange(false);
      toast({
        title: "User created",
        description: `${created.name} can sign in with ${created.email}.`,
      });
    } catch (err) {
      const message =
        err instanceof JiraApiError ? err.message : "Could not create user.";
      setError(message);
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Users"
      action={
        <Button type="button" size="sm" className="h-9" onClick={() => setOpen(true)}>
          <UserPlus className="size-3.5" />
          New user
        </Button>
      }
    >
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">All users</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Jira staff accounts that can sign in and be assigned tasks.
            </p>
          </div>
          <span className="text-xs text-muted-foreground">{people.length} total</span>
        </div>
        {people.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No users yet. Create the first account with New user.
          </p>
        ) : (
          <ul className="grid gap-2">
            {people.map((person) => (
              <UserRow key={person.id} person={person} />
            ))}
          </ul>
        )}
      </section>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="w-[min(100%-2rem,26rem)] gap-0 p-0">
          <DialogHeader className="border-b border-border px-6 py-5 pr-12">
            <DialogTitle>Create user</DialogTitle>
            <DialogDescription>
              Add a Jira staff account. Normal users can be assigned tasks.
            </DialogDescription>
          </DialogHeader>
          <form id="create-jira-user" className="grid gap-3 px-6 py-5" onSubmit={handleCreate}>
            <div className="grid gap-1.5">
              <Label htmlFor="user-name">Name</Label>
              <Input
                id="user-name"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Full name"
                autoComplete="off"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="name@company.com"
                autoComplete="off"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="user-password">Password</Label>
              <div className="relative">
                <Input
                  id="user-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  className="pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="user-role">Role</Label>
              <Select
                value={form.role}
                onValueChange={(value: JiraRole) => setForm((prev) => ({ ...prev, role: value }))}
              >
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Choose role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Normal user</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </form>
          <DialogFooter className="border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="create-jira-user" disabled={submitting}>
              {submitting ? "Creating…" : "Create user"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
