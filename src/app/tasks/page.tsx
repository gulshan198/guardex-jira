"use client";

import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { CreateTaskButton } from "@/components/create-dialogs";
import { KanbanBoard } from "@/components/kanban-board";
import { TaskTable } from "@/components/task-table";
import { ViewToggle, type BoardView } from "@/components/view-toggle";
import { canAccessProject, useTasks } from "@/lib/task-store";

export default function AllTasksPage() {
  const { user, projects, tasks, moveTask } = useTasks();
  const [view, setView] = useState<BoardView>("board");
  const visibleProjects = projects.filter((project) => canAccessProject(user, project));
  const visibleTasks = tasks.filter((task) => visibleProjects.some((project) => project.id === task.projectId));
  const names: string[] = [];
  for (const project of visibleProjects) {
    for (const stage of project.stages) {
      if (!names.includes(stage.name)) names.push(stage.name);
    }
  }

  return (
    <AppShell
      title="Tasks"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <ViewToggle value={view} onChange={setView} />
          <CreateTaskButton />
        </div>
      }
    >
      {view === "table" ? (
        <TaskTable tasks={visibleTasks} projects={visibleProjects} />
      ) : (
        <KanbanBoard
          tasks={visibleTasks}
          projects={visibleProjects}
          showProject
          columns={names.map((name) => ({ id: name, label: name }))}
          columnId={(task) => {
            const project = visibleProjects.find((item) => item.id === task.projectId);
            return project?.stages.find((stage) => stage.id === task.stageId)?.name ?? "";
          }}
          onStage={moveTask}
          onMove={(taskId, columnName) => {
            const task = visibleTasks.find((item) => item.id === taskId);
            const project = visibleProjects.find((item) => item.id === task?.projectId);
            const stage = project?.stages.find((item) => item.name === columnName);
            if (stage) moveTask(taskId, stage.id);
          }}
        />
      )}
    </AppShell>
  );
}
