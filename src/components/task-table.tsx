"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { StageChipMenu } from "@/components/create-dialogs";
import { UserAvatar } from "@/components/user-avatar";
import { stageTone, stageTones } from "@/lib/stage-tones";
import { dueStatus, formatShortDate, priorityDot, priorityTone } from "@/lib/task-meta";
import {
  FIXED_STAGES,
  normalizeStageId,
  personName,
  subtaskProgress,
  type Project,
  type Task,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

export function TaskTable({
  tasks,
  projects,
  showProject = true,
  onStageChange,
}: {
  tasks: Task[];
  projects: Project[];
  showProject?: boolean;
  onStageChange?: (taskId: string, stageId: string) => void;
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
      <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Task</th>
            {showProject ? <th className="px-4 py-3 font-medium">Project</th> : null}
            <th className="px-4 py-3 font-medium">Assignee</th>
            <th className="px-4 py-3 font-medium">Priority</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Stage</th>
            <th className="px-4 py-3 font-medium">Start</th>
            <th className="px-4 py-3 font-medium">Due</th>
            <th className="px-4 py-3 font-medium">Completed</th>
            <th className="px-4 py-3 font-medium">Subtasks</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task, index) => {
            const project = projects.find((item) => item.id === task.projectId);
            const stageId = normalizeStageId(task.stageId);
            const stageIndex = Math.max(0, FIXED_STAGES.findIndex((stage) => stage.id === stageId));
            const progress = subtaskProgress(task);
            const due = dueStatus(task.dueDate, stageId);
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
                  <div className="flex min-w-0 items-center gap-2">
                    <UserAvatar userId={task.assigneeId} size="xs" showTooltip={false} />
                    <span className="truncate text-xs text-muted-foreground">
                      {personName(task.assigneeId).split(" ")[0]}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold capitalize",
                      priorityTone[task.priority],
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", priorityDot[task.priority])} />
                    {task.priority}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {onStageChange ? (
                    <StageChipMenu
                      value={stageId}
                      label={task.title}
                      stages={FIXED_STAGES}
                      toneClass={cn(
                        "whitespace-nowrap",
                        stageTones[stageIndex % stageTones.length],
                      )}
                      onChange={(next) => onStageChange(task.id, next)}
                    />
                  ) : (
                    <span
                      className={cn(
                        "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        stageTone(stageIndex),
                      )}
                    >
                      {FIXED_STAGES[stageIndex]?.name}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {formatShortDate(task.startDate)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {due?.kind === "overdue" ? (
                    <span className="rounded-full bg-todo px-2 py-0.5 text-xs font-semibold text-todo-foreground">
                      Overdue
                    </span>
                  ) : due?.kind === "today" ? (
                    <span className="rounded-full bg-progress px-2 py-0.5 text-xs font-semibold text-progress-foreground">
                      Today
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{due?.label ?? "—"}</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {task.completedAt ? formatShortDate(task.completedAt) : "—"}
                </td>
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
