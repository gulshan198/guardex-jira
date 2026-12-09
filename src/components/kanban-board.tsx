"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import { StageChipMenu } from "@/components/create-dialogs";
import { UserAvatar } from "@/components/user-avatar";
import { stageTone, stageTones } from "@/lib/stage-tones";
import { stripHtml, truncateText } from "@/lib/schemas";
import { formatDateLabel, priorityTone } from "@/lib/task-meta";
import { subtaskProgress, type Project, type Task } from "@/lib/task-store";
import { cn } from "@/lib/utils";

export function KanbanBoard({
  tasks,
  projects,
  columns,
  columnId,
  showProject,
  onMove,
  onStage,
}: {
  tasks: Task[];
  projects: Project[];
  columns: { id: string; label: string }[];
  columnId: (task: Task) => string;
  showProject: boolean;
  onMove: (id: string, columnId: string) => void;
  onStage: (id: string, stageId: string) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  return (
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] items-start gap-4">
      {columns.map((column, index) => {
        const cards = tasks.filter((task) => columnId(task) === column.id);
        return (
          <motion.section
            key={column.id}
            aria-labelledby={`col-${column.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onDragOver={(event) => {
              event.preventDefault();
              setOverColumn(column.id);
            }}
            onDragLeave={() => setOverColumn((current) => (current === column.id ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              const id = event.dataTransfer.getData("text/plain");
              if (id) onMove(id, column.id);
              setDragId(null);
              setOverColumn(null);
            }}
            className={cn(
              "flex max-h-[70vh] min-h-72 min-w-0 flex-col rounded-xl border border-border bg-card shadow-[0_4px_20px_-4px_hsl(220_9%_15%/0.12)] transition-[border-color,background-color] duration-160",
              overColumn === column.id && "border-primary/45 bg-primary/[0.04]",
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <h2 id={`col-${column.id}`} className="truncate text-sm font-semibold">
                {column.label}
              </h2>
              <p className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${stageTone(index)}`}>
                {cards.length}
              </p>
            </div>
            <ul className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
              {cards.length === 0 ? (
                <li className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                  No tasks in this column.
                </li>
              ) : (
                cards.map((task, cardIndex) => {
                  const project = projects.find((item) => item.id === task.projectId);
                  const stageIndex = project?.stages.findIndex((stage) => stage.id === task.stageId) ?? 0;
                  const progress = subtaskProgress(task);
                  return (
                    <motion.li
                      key={task.id}
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      whileHover={{ y: -1 }}
                      transition={{ delay: 0.06 + cardIndex * 0.035, duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <article
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", task.id);
                          event.dataTransfer.effectAllowed = "move";
                          setDragId(task.id);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverColumn(null);
                        }}
                        className={cn(
                          "rounded-lg border border-border bg-background px-3 py-3 transition-[border-color,box-shadow,opacity,transform] duration-160",
                          dragId === task.id
                            ? "scale-[0.98] rotate-1 opacity-45"
                            : "hover:border-primary/40 hover:shadow-[0_8px_20px_-12px_rgba(0,0,0,0.28)]",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium leading-5 text-pretty">
                            <Link href={`/tasks/${task.id}`} className="hover:text-primary">
                              {task.title}
                            </Link>
                          </h3>
                          {project ? (
                            <StageChipMenu
                              value={task.stageId}
                              label={task.title}
                              stages={project.stages}
                              toneClass={stageTones[Math.max(0, stageIndex) % stageTones.length]}
                              onChange={(stageId) => onStage(task.id, stageId)}
                            />
                          ) : null}
                        </div>
                        {task.description ? (
                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {truncateText(stripHtml(task.description), 90)}
                          </p>
                        ) : null}
                        {showProject && project ? (
                          <p className="mt-2 text-xs font-medium text-primary">{project.name}</p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize",
                              priorityTone[task.priority],
                            )}
                          >
                            {task.priority}
                          </span>
                          {task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <UserAvatar userId={task.assigneeId} size="sm" />
                          {task.dueDate ? <span>Due {formatDateLabel(task.dueDate)}</span> : null}
                          {progress ? (
                            <span>
                              {progress.done}/{progress.total}
                            </span>
                          ) : null}
                          {task.attachments.length > 0 ? <span>{task.attachments.length} files</span> : null}
                          {task.comments.length > 0 ? <span>{task.comments.length} comments</span> : null}
                        </div>
                      </article>
                    </motion.li>
                  );
                })
              )}
            </ul>
          </motion.section>
        );
      })}
    </div>
  );
}
