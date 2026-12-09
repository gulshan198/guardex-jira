"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { CreateTaskButton, EditProjectButton } from "@/components/create-dialogs";
import { ExpandableHtml } from "@/components/expandable-text";
import { KanbanBoard } from "@/components/kanban-board";
import { TaskTable } from "@/components/task-table";
import { AvatarGroup, UserAvatar } from "@/components/user-avatar";
import { ViewToggle, type BoardView } from "@/components/view-toggle";
import { stageTone } from "@/lib/stage-tones";
import { canAccessProject, useTasks } from "@/lib/task-store";

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function ProjectBoard() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user, projects, tasks, moveTask } = useTasks();
  const [view, setView] = useState<BoardView>("table");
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
      <section className="mb-5 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">About</h2>
            <ExpandableHtml html={project.description} className="mt-2" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {project.stages.map((stage, index) => (
                <span
                  key={stage.id}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stageTone(index)}`}
                >
                  {stage.name}
                </span>
              ))}
            </div>
          </div>

          <div className="grid shrink-0 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:w-[22rem]">
            <div className="flex items-center gap-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Lead</p>
                <div className="mt-1">
                  <UserAvatar userId={project.leadId} size="sm" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Created by</p>
                <div className="mt-1">
                  <UserAvatar userId={project.createdById} size="sm" />
                </div>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Created</p>
              <p className="mt-1 font-medium">{formatWhen(project.createdAt)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Updated</p>
              <p className="mt-1 font-medium">{formatWhen(project.updatedAt)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Access</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <AvatarGroup userIds={project.memberIds} size="sm" />
                <span className="text-xs text-muted-foreground">
                  {scoped.length} task{scoped.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Work</h2>
        <ViewToggle value={view} onChange={setView} />
      </div>

      {view === "table" ? (
        <TaskTable tasks={scoped} projects={projects} showProject={false} />
      ) : (
        <KanbanBoard
          tasks={scoped}
          projects={projects}
          showProject={false}
          columns={project.stages.map((stage) => ({ id: stage.id, label: stage.name }))}
          columnId={(task) => task.stageId}
          onMove={moveTask}
          onStage={moveTask}
        />
      )}
    </AppShell>
  );
}
