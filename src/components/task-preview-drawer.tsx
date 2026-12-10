"use client";

import Link from "next/link";
import { CalendarDays, ExternalLink, Flag, UserRound } from "lucide-react";
import { AttachmentList } from "@/components/attachment-list";
import { ExpandableHtml } from "@/components/expandable-text";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { UserAvatar } from "@/components/user-avatar";
import { stageTone } from "@/lib/stage-tones";
import { dueStatus, formatDateLabel, formatShortDate, priorityDot, priorityTone } from "@/lib/task-meta";
import {
  FIXED_STAGES,
  normalizeStageId,
  personName,
  subtaskProgress,
  useTasks,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

export function TaskPreviewDrawer({
  taskId,
  open,
  onOpenChange,
}: {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { tasks, toggleSubtask } = useTasks();
  const { toast } = useToast();
  const task = tasks.find((item) => item.id === taskId);
  const stageIndex = task
    ? FIXED_STAGES.findIndex((stage) => stage.id === normalizeStageId(task.stageId))
    : -1;
  const progress = task ? subtaskProgress(task) : null;
  const due = task ? dueStatus(task.dueDate, normalizeStageId(task.stageId)) : null;

  return (
    <Sheet open={open && Boolean(task)} onOpenChange={onOpenChange}>
      <SheetContent className="sm:w-[min(100%,26rem)]">
        {task ? (
          <>
            <SheetHeader className="space-y-0 gap-0 border-b-0 px-5 pb-0 pt-4 pr-12">
              <SheetDescription className="sr-only">
                Preview of {task.title}
              </SheetDescription>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", stageTone(Math.max(0, stageIndex)))}>
                  {FIXED_STAGES[Math.max(0, stageIndex)]?.name}
                </span>
                {due?.kind === "overdue" ? (
                  <span className="rounded-full bg-todo px-2 py-0.5 text-[11px] font-semibold text-todo-foreground">
                    Overdue
                  </span>
                ) : null}
                {due?.kind === "today" ? (
                  <span className="rounded-full bg-progress px-2 py-0.5 text-[11px] font-semibold text-progress-foreground">
                    Due today
                  </span>
                ) : null}
              </div>
              <SheetTitle className="mt-2 text-lg leading-snug text-pretty">{task.title}</SheetTitle>
            </SheetHeader>

            <SheetBody className="flex flex-col gap-0 px-0 py-0">
              <div className="grid grid-cols-2 gap-px border-y border-border bg-border">
                <div className="bg-card px-5 py-3">
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <UserRound className="size-3" />
                    Assignee
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <UserAvatar userId={task.assigneeId} size="xs" showTooltip={false} />
                    <span className="truncate text-sm font-medium">{personName(task.assigneeId)}</span>
                  </div>
                </div>
                <div className="bg-card px-5 py-3">
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Flag className="size-3" />
                    Priority
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium capitalize">
                    <span className={cn("size-2 rounded-full", priorityDot[task.priority])} />
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", priorityTone[task.priority])}>
                      {task.priority}
                    </span>
                  </p>
                </div>
                <div className="bg-card px-5 py-3">
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <CalendarDays className="size-3" />
                    Due
                  </p>
                  <p
                    className={cn(
                      "mt-1.5 text-sm font-medium",
                      due?.kind === "overdue" && "text-todo-foreground",
                      due?.kind === "today" && "text-progress-foreground",
                    )}
                  >
                    {due?.label ?? "—"}
                  </p>
                </div>
                <div className="bg-card px-5 py-3">
                  <p className="text-[11px] text-muted-foreground">Dates</p>
                  <p className="mt-1.5 text-sm">
                    <span className="text-muted-foreground">Start </span>
                    <span className="font-medium">{formatShortDate(task.startDate)}</span>
                  </p>
                  <p className="mt-0.5 text-sm">
                    <span className="text-muted-foreground">Done </span>
                    <span className="font-medium">
                      {task.completedAt ? formatDateLabel(task.completedAt) : "—"}
                    </span>
                  </p>
                </div>
              </div>

              {task.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 border-b border-border px-5 py-3">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="space-y-4 px-5 py-4">
                {task.description && task.description !== "<p></p>" ? (
                  <section>
                    <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-foreground">Description</h3>
                    <ExpandableHtml html={task.description} className="text-sm leading-relaxed text-muted-foreground" />
                  </section>
                ) : null}

                {task.subtasks.length > 0 ? (
                  <section>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold tracking-wide text-foreground">Subtasks</h3>
                      {progress ? (
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {progress.done}/{progress.total}
                        </span>
                      ) : null}
                    </div>
                    {progress ? (
                      <div className="mb-2 h-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }}
                        />
                      </div>
                    ) : null}
                    <ul className="overflow-hidden rounded-lg border border-border">
                      {task.subtasks.map((sub, index) => (
                        <li key={sub.id} className={cn(index > 0 && "border-t border-border")}>
                          <button
                            type="button"
                            onClick={() => {
                              void (async () => {
                                const message = await toggleSubtask(task.id, sub.id);
                                if (message) {
                                  toast({
                                    title: "Could not update subtask",
                                    description: message,
                                    variant: "destructive",
                                  });
                                }
                              })();
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <span
                              className={cn(
                                "inline-flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                                sub.done
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-card",
                              )}
                            >
                              {sub.done ? "✓" : ""}
                            </span>
                            <span className={cn(sub.done && "text-muted-foreground line-through")}>{sub.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {task.attachments.length > 0 ? (
                  <section>
                    <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-foreground">Attachments</h3>
                    <AttachmentList attachments={task.attachments} editable={false} />
                  </section>
                ) : null}
              </div>
            </SheetBody>

            <SheetFooter className="px-5 py-3">
              <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                <Link href={`/tasks/${task.id}`}>
                  Open full task
                  <ExternalLink className="size-3.5" />
                </Link>
              </Button>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
