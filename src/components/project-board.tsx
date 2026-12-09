"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarClock, CalendarPlus, UserRound, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CreateTaskButton, EditProjectButton } from "@/components/create-dialogs";
import { ExpandableHtml } from "@/components/expandable-text";
import { KanbanBoard } from "@/components/kanban-board";
import { AvatarGroup, UserAvatar } from "@/components/user-avatar";
import { stageTone } from "@/lib/stage-tones";
import { canAccessProject, useTasks } from "@/lib/task-store";

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function ProjectBoard() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user, projects, tasks, moveTask } = useTasks();
  const project = projects.find((item) => item.id === id);

  if (!project || !canAccessProject(user, project)) {
    return (
      <AppShell title="Project">
        <p className="text-sm text-muted-foreground">
          That project is not in your workspace.{" "}
          <Link href="/projects" className="font-medium text-primary">
            Back to projects
          </Link>
        </p>
      </AppShell>
    );
  }

  const scoped = tasks.filter((task) => task.projectId === project.id);

  return (
    <AppShell
      title={project.name}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/projects" className="text-sm font-medium text-primary">
            All projects
          </Link>
          <EditProjectButton project={project} />
          <CreateTaskButton projectId={project.id} />
        </div>
      }
    >
      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">About</h2>
          <ExpandableHtml html={project.description} className="mt-3" />
          <div className="mt-4 flex flex-wrap gap-2">
            {project.stages.map((stage, index) => (
              <span
                key={stage.id}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stageTone(index)}`}
              >
                {stage.name}
              </span>
            ))}
          </div>
        </section>

        <aside className="grid gap-3 rounded-xl border border-border bg-card p-5 text-sm">
          <div className="flex items-center gap-3">
            <UserRound className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Managed by</p>
              <div className="mt-1.5">
                <UserAvatar userId={project.leadId} size="md" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <UserRound className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Created by</p>
              <div className="mt-1.5">
                <UserAvatar userId={project.createdById} size="md" />
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <CalendarPlus className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">Created</p>
              <p className="mt-0.5 font-medium">{formatWhen(project.createdAt)}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">Last updated</p>
              <p className="mt-0.5 font-medium">{formatWhen(project.updatedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Users className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Access</p>
              <div className="mt-1.5">
                <AvatarGroup userIds={project.memberIds} size="md" />
              </div>
            </div>
          </div>
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            {scoped.length} task{scoped.length === 1 ? "" : "s"} on this board
          </p>
        </aside>
      </div>

      <KanbanBoard
        tasks={scoped}
        projects={projects}
        showProject={false}
        columns={project.stages.map((stage) => ({ id: stage.id, label: stage.name }))}
        columnId={(task) => task.stageId}
        onMove={moveTask}
        onStage={moveTask}
      />
    </AppShell>
  );
}
