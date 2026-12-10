"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  ListTodo,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CreateTaskButton } from "@/components/create-dialogs";
import { ClampedText } from "@/components/expandable-text";
import { UserAvatar } from "@/components/user-avatar";
import { formatDateLabel } from "@/lib/task-meta";
import { stripHtml } from "@/lib/schemas";
import {
  FIXED_STAGES,
  isDoneStage,
  stageName,
  useTasks,
  type Task,
  type User,
} from "@/lib/task-store";

function stageCounts(tasks: Task[]) {
  return FIXED_STAGES.map((stage) => ({
    ...stage,
    count: tasks.filter((task) => task.stageId === stage.id).length,
  }));
}

function UserProgressCard({ person, tasks }: { person: User; tasks: Task[] }) {
  const assigned = tasks.filter((task) => task.assigneeId === person.id);
  const done = assigned.filter((task) => task.stageId === "done" || Boolean(task.completedAt));
  const pending = assigned.length - done.length;
  const byStage = stageCounts(assigned);
  const pct = assigned.length === 0 ? 0 : Math.round((done.length / assigned.length) * 100);

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar userId={person.id} size="md" />
          <div className="min-w-0">
            <p className="truncate font-medium">{person.name}</p>
            <p className="truncate text-xs text-muted-foreground">{person.email}</p>
          </div>
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">{pct}%</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{assigned.length}</span> assigned
        </span>
        <span>
          <span className="font-semibold text-foreground">{done.length}</span> done
        </span>
        <span>
          <span className="font-semibold text-foreground">{pending}</span> pending
        </span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {byStage.map((stage) => (
          <li
            key={stage.id}
            className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
          >
            {stage.name}: {stage.count}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const { user, authReady, staff, projects, tasks } = useTasks();
  const router = useRouter();

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role === "user") router.replace("/tasks");
  }, [authReady, router, user]);

  if (!authReady) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Checking session…
      </main>
    );
  }

  if (!user || user.role !== "admin") return null;

  const openTasks = tasks.filter((task) => {
    const project = projects.find((item) => item.id === task.projectId);
    return project ? !isDoneStage(project, task.stageId) : task.stageId !== "done";
  });
  const doneTasks = tasks.length - openTasks.length;
  const normalUsers = staff.filter((person) => person.role === "user");
  const byStage = stageCounts(tasks);
  const recentPending = openTasks
    .slice()
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
    .slice(0, 8);

  const kpis = [
    {
      label: "Staff",
      value: normalUsers.length,
      hint: "Normal users",
      icon: Users,
      tone: "bg-progress text-progress-foreground",
    },
    {
      label: "Open tasks",
      value: openTasks.length,
      hint: "Still in progress",
      icon: CircleDashed,
      tone: "bg-todo text-todo-foreground",
    },
    {
      label: "Completed",
      value: doneTasks,
      hint: "Moved to Done",
      icon: CheckCircle2,
      tone: "bg-done text-done-foreground",
    },
    {
      label: "All tasks",
      value: tasks.length,
      hint: "In workspace",
      icon: ClipboardList,
      tone: "bg-primary/10 text-primary",
    },
  ];

  return (
    <AppShell title="Dashboard" action={<CreateTaskButton />}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-lg border border-border bg-card px-3.5 py-3">
              <div className="flex items-center gap-3">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-md ${kpi.tone}`}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  <p className="text-xl font-semibold leading-tight tracking-tight tabular-nums">{kpi.value}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{kpi.hint}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <h2 className="text-sm font-semibold">User progress</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {normalUsers.map((person) => (
            <UserProgressCard key={person.id} person={person} tasks={tasks} />
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">Task progress</h2>
            </div>
            <Link href="/tasks" className="text-sm font-medium text-primary">
              Open board
            </Link>
          </div>
          <ul className="grid gap-2">
            {byStage.map((stage) => {
              const width = tasks.length === 0 ? 0 : Math.round((stage.count / tasks.length) * 100);
              return (
                <li key={stage.id} className="rounded-lg border border-border px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{stage.name}</span>
                    <span className="tabular-nums text-muted-foreground">{stage.count}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${width}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListTodo className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">Pending work</h2>
            </div>
            <span className="text-xs text-muted-foreground">{openTasks.length} open</span>
          </div>
          {recentPending.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing pending.
            </p>
          ) : (
            <ul className="grid gap-2">
              {recentPending.map((task) => {
                const project = projects.find((item) => item.id === task.projectId);
                return (
                  <li key={task.id}>
                    <Link
                      href={`/tasks/${task.id}`}
                      className="block rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium">{task.title}</p>
                        <UserAvatar userId={task.assigneeId} size="sm" />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {stageName(project, task.stageId)}
                        {task.dueDate ? ` · due ${formatDateLabel(task.dueDate)}` : ""}
                      </p>
                      <ClampedText text={stripHtml(task.description)} max={80} className="mt-1" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
