"use client";

import { Suspense, useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { CreateTaskButton } from "@/components/create-dialogs";
import { KanbanBoard } from "@/components/kanban-board";
import {
  applyTaskFilters,
  countActiveFilters,
  emptyTaskFilters,
  filtersFromSearchParams,
  searchParamsFromFilters,
  TaskFilters,
  type TaskFilterState,
} from "@/components/task-filters";
import { TaskPreviewDrawer } from "@/components/task-preview-drawer";
import { TaskTable } from "@/components/task-table";
import { ViewToggle, type BoardView } from "@/components/view-toggle";
import { canAccessProject, FIXED_STAGES, normalizeStageId, useTasks } from "@/lib/task-store";

function TasksPageContent() {
  const { user, projects, tasks, moveTask } = useTasks();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [view, setView] = useState<BoardView>(() =>
    searchParams.get("view") === "table" ? "table" : "board",
  );
  const [filters, setFilters] = useState<TaskFilterState>(() => filtersFromSearchParams(searchParams));
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const visibleProjects = projects.filter((project) => canAccessProject(user, project));
  const boardFilters = view === "board" ? { ...filters, stageId: "all" as const } : filters;
  const visibleTasks = useMemo(
    () =>
      applyTaskFilters(
        tasks.filter((task) => visibleProjects.some((project) => project.id === task.projectId)),
        boardFilters,
      ),
    [boardFilters, tasks, visibleProjects],
  );
  const activeFilterCount = countActiveFilters(filters, { ignoreStage: view === "board" });

  useEffect(() => {
    const next = searchParamsFromFilters(filters);
    if (view === "table") next.set("view", "table");
    const upcoming = next.toString();
    const current = typeof window !== "undefined" ? window.location.search.replace(/^\?/, "") : "";
    if (current !== upcoming) {
      router.replace(upcoming ? `${pathname}?${upcoming}` : pathname, { scroll: false });
    }
  }, [filters, pathname, router, view]);

  function updateFilters(next: TaskFilterState) {
    setFilters(next);
  }

  return (
    <AppShell
      title="Tasks"
      hidePageHeading
      action={
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TaskFilters
            value={filters}
            onChange={updateFilters}
            projects={visibleProjects}
            showStage={view === "table"}
            className="min-w-0 flex-1"
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {activeFilterCount > 0 ? (
              <p className="text-xs text-muted-foreground">
                Showing {visibleTasks.length} task{visibleTasks.length === 1 ? "" : "s"}
              </p>
            ) : null}
            <ViewToggle value={view} onChange={setView} />
            <CreateTaskButton />
          </div>
        </div>
      }
    >
      {view === "table" ? (
        <TaskTable
          tasks={visibleTasks}
          projects={visibleProjects}
          onStageChange={(id, stageId) => startTransition(() => moveTask(id, stageId))}
        />
      ) : (
        <KanbanBoard
          tasks={visibleTasks}
          projects={visibleProjects}
          showProject
          columns={FIXED_STAGES.map((stage) => ({ id: stage.id, label: stage.name }))}
          columnId={(task) => normalizeStageId(task.stageId)}
          onMove={(id, stageId) => {
            startTransition(() => moveTask(id, stageId));
          }}
          onOpenTask={setPreviewId}
        />
      )}
      <TaskPreviewDrawer
        taskId={previewId}
        open={Boolean(previewId)}
        onOpenChange={(open) => {
          if (!open) setPreviewId(null);
        }}
      />
    </AppShell>
  );
}

export default function AllTasksPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Tasks" hidePageHeading>
          <p className="text-sm text-muted-foreground">Loading tasks…</p>
        </AppShell>
      }
    >
      <TasksPageContent />
    </Suspense>
  );
}
