"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { UserAvatar } from "@/components/user-avatar";
import { stageTone } from "@/lib/stage-tones";
import { formatDateLabel, priorityTone } from "@/lib/task-meta";
import { stageName, subtaskProgress, type Project, type Task } from "@/lib/task-store";
import { cn } from "@/lib/utils";

export function TaskTable({
  tasks,
  projects,
  showProject = true,
}: {
  tasks: Task[];
  projects: Project[];
  showProject?: boolean;
}) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-sm text-muted-foreground">
        No tasks to show.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[64rem] border-collapse text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Task</th>
            {showProject ? <th className="px-4 py-3 font-medium">Project</th> : null}
            <th className="px-4 py-3 font-medium">Assignee</th>
            <th className="px-4 py-3 font-medium">Priority</th>
            <th className="px-4 py-3 font-medium">Stage</th>
            <th className="px-4 py-3 font-medium">Tags</th>
            <th className="px-4 py-3 font-medium">Start</th>
            <th className="px-4 py-3 font-medium">Due</th>
            <th className="px-4 py-3 font-medium">Completed</th>
            <th className="px-4 py-3 font-medium">Subtasks</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task, index) => {
            const project = projects.find((item) => item.id === task.projectId);
            const stageIndex = project?.stages.findIndex((stage) => stage.id === task.stageId) ?? 0;
            const progress = subtaskProgress(task);
            return (
              <motion.tr
                key={task.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03, duration: 0.2 }}
                className="border-b border-border last:border-b-0 hover:bg-muted/30"
              >
                <td className="px-4 py-3">
                  <Link href={`/tasks/${task.id}`} className="font-medium hover:text-primary">
                    {task.title}
                  </Link>
                </td>
                {showProject ? (
                  <td className="px-4 py-3 text-muted-foreground">
                    {project ? (
                      <Link href={`/projects/${project.id}`} className="hover:text-primary">
                        {project.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                ) : null}
                <td className="px-4 py-3">
                  <UserAvatar userId={task.assigneeId} size="sm" />
                </td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold capitalize", priorityTone[task.priority])}>
                    {task.priority}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", stageTone(Math.max(0, stageIndex)))}>
                    {stageName(project, task.stageId)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {task.tags.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      task.tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {tag}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateLabel(task.startDate)}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateLabel(task.dueDate)}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateLabel(task.completedAt)}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {progress ? `${progress.done}/${progress.total}` : "—"}
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
