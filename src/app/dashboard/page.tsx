"use client";

import Link from "next/link";
import {
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  FolderKanban,
  ListTodo,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CreateProjectButton, CreateTaskButton } from "@/components/create-dialogs";
import { ClampedText } from "@/components/expandable-text";
import { AvatarGroup, UserAvatar } from "@/components/user-avatar";
import { formatDateLabel } from "@/lib/task-meta";
import { canAccessProject, stageName, useTasks } from "@/lib/task-store";
import { stripHtml } from "@/lib/schemas";

export default function DashboardPage() {
  const { user, projects, tasks } = useTasks();
  const visibleProjects = projects.filter((project) => canAccessProject(user, project));
  const visibleTasks = tasks.filter((task) => visibleProjects.some((project) => project.id === task.projectId));
  const mine = visibleTasks.filter((task) => task.assigneeId === user?.id);
  const openTasks = visibleTasks.filter((task) => {
    const project = visibleProjects.find((item) => item.id === task.projectId);
    if (!project) return false;
    const last = project.stages[project.stages.length - 1];
    return last ? task.stageId !== last.id : true;
  });
  const doneTasks = visibleTasks.length - openTasks.length;

  const kpis = [
    {
      label: "Projects",
      value: visibleProjects.length,
      hint: "Shared with you",
      icon: FolderKanban,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Assigned to you",
      value: mine.length,
      hint: "Across open projects",
      icon: ClipboardList,
      tone: "bg-progress text-progress-foreground",
    },
    {
      label: "Open tasks",
      value: openTasks.length,
      hint: "Not in the final stage",
      icon: CircleDashed,
      tone: "bg-todo text-todo-foreground",
    },
    {
      label: "Completed",
      value: doneTasks,
      hint: "In the final stage",
      icon: CheckCircle2,
      tone: "bg-done text-done-foreground",
    },
  ];

  return (
    <AppShell
      title="Dashboard"
      action={
        <div className="flex flex-wrap gap-2">
          <CreateProjectButton />
          <CreateTaskButton />
        </div>
      }
    >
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
                  <p className="text-xl font-semibold tabular-nums tracking-tight leading-tight">{kpi.value}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{kpi.hint}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FolderKanban className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">Your projects</h2>
            </div>
            <Link href="/projects" className="text-sm font-medium text-primary">
              View all
            </Link>
          </div>
          {visibleProjects.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No projects are shared with you.
            </p>
          ) : (
            <ul className="grid gap-3">
              {visibleProjects.slice(0, 4).map((project) => {
                const count = visibleTasks.filter((task) => task.projectId === project.id).length;
                return (
                  <li key={project.id}>
                    <Link
                      href={`/projects/${project.id}`}
                      className="block rounded-lg border border-border px-3 py-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium">{project.name}</p>
                        <span className="shrink-0 text-xs text-muted-foreground">{count} tasks</span>
                      </div>
                      <ClampedText text={stripHtml(project.description)} max={90} className="mt-1" />
                      <div className="mt-2">
                        <AvatarGroup userIds={project.memberIds} size="sm" max={4} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListTodo className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">Your tasks</h2>
            </div>
            <Link href="/tasks" className="text-sm font-medium text-primary">
              View all
            </Link>
          </div>
          {mine.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing assigned to you right now.
            </p>
          ) : (
            <ul className="grid gap-3">
              {mine.slice(0, 6).map((task) => {
                const project = visibleProjects.find((item) => item.id === task.projectId);
                return (
                  <li key={task.id}>
                    <Link
                      href={`/tasks/${task.id}`}
                      className="block rounded-lg border border-border px-3 py-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium">{task.title}</p>
                        <UserAvatar userId={task.assigneeId} size="sm" />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {project?.name} · {stageName(project, task.stageId)}
                        {task.dueDate ? ` · due ${formatDateLabel(task.dueDate)}` : ""}
                      </p>
                      <ClampedText text={stripHtml(task.description)} max={90} className="mt-1" />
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
