"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { AttachmentList } from "@/components/attachment-list";
import { EditTaskButton } from "@/components/create-dialogs";
import { ExpandableHtml } from "@/components/expandable-text";
import { RichTextEditor, RichTextView } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/user-avatar";
import { jiraKeys, useJiraTaskQuery } from "@/lib/jira-queries";
import { commentSchema, type CommentValues } from "@/lib/schemas";
import { stageTone } from "@/lib/stage-tones";
import { formatDateLabel, priorityTone } from "@/lib/task-meta";
import {
  canEditTask,
  canSeeTask,
  canToggleSubtask,
  FIXED_STAGES,
  normalizeStageId,
  personName,
  subtaskProgress,
  useTasks,
  type Attachment,
  type Comment,
  type Task,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function CommentComposer({
  onSubmit,
  placeholder = "Write a comment…",
  submitLabel = "Post comment",
}: {
  onSubmit: (body: string, attachments: Attachment[]) => string | null | Promise<string | null | void>;
  placeholder?: string;
  submitLabel?: string;
}) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { body: "" },
  });

  return (
    <form
      className="grid gap-2"
      onSubmit={form.handleSubmit(async (values) => {
        const message = await onSubmit(values.body, attachments);
        if (message) {
          setError(message);
          return;
        }
        form.reset({ body: "" });
        setAttachments([]);
        setError(null);
      })}
    >
      <Controller
        control={form.control}
        name="body"
        render={({ field }) => (
          <RichTextEditor
            value={field.value}
            onChange={field.onChange}
            placeholder={placeholder}
            minHeight="4.5rem"
          />
        )}
      />
      {form.formState.errors.body ? (
        <p className="text-sm text-destructive">{form.formState.errors.body.message}</p>
      ) : null}
      <AttachmentList attachments={attachments} onChange={setAttachments} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="justify-self-start">
        {submitLabel}
      </Button>
    </form>
  );
}

function CommentList({ comments }: { comments: Comment[] }) {
  const roots = comments.filter((comment) => !comment.parentId);
  if (roots.length === 0) return null;

  return (
    <ul className="grid gap-4">
      {roots.map((comment) => {
        const name = personName(comment.authorId);
        return (
          <li key={comment.id} className="flex gap-3">
            <UserAvatar userId={comment.authorId} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <span className="font-medium" title={name}>
                  {name}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">{formatWhen(comment.createdAt)}</span>
              </p>
              <RichTextView html={comment.body} className="mt-1" />
              {comment.attachments.length > 0 ? (
                <div className="mt-3">
                  <AttachmentList attachments={comment.attachments} editable={false} />
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SubtaskPanel({ task }: { task: Task }) {
  const { user, addSubtask, toggleSubtask, removeSubtask } = useTasks();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const canManage = canEditTask(user, task);
  const canToggle = canToggleSubtask(user, task);
  const progress = subtaskProgress(task);

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Subtasks</h2>
        {progress ? (
          <p className="text-xs font-medium text-muted-foreground">
            {progress.done}/{progress.total} done
          </p>
        ) : null}
      </div>
      {progress ? (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${(progress.done / progress.total) * 100}%` }}
          />
        </div>
      ) : null}
      <ul className="mt-4 grid gap-2">
        {task.subtasks.length === 0 ? (
          <li className="text-sm text-muted-foreground">
            {canManage ? "No subtasks yet. Track checklist items here." : "No subtasks yet."}
          </li>
        ) : (
          task.subtasks.map((sub) => (
            <li
              key={sub.id}
              className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
            >
              <button
                type="button"
                disabled={!canToggle}
                onClick={() => {
                  void (async () => {
                    const message = await toggleSubtask(task.id, sub.id);
                    if (message) setError(message);
                    else setError(null);
                  })();
                }}
                className={cn(
                  "inline-flex size-5 shrink-0 items-center justify-center rounded border",
                  sub.done
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-card text-transparent",
                  !canToggle && "opacity-60",
                )}
                aria-label={sub.done ? "Mark incomplete" : "Mark complete"}
              >
                <Check className="size-3" />
              </button>
              <span className={cn("min-w-0 flex-1 text-sm", sub.done && "text-muted-foreground line-through")}>
                {sub.title}
              </span>
              {canManage ? (
                <button
                  type="button"
                  onClick={() => {
                    void (async () => {
                      const message = await removeSubtask(task.id, sub.id);
                      if (message) setError(message);
                      else setError(null);
                    })();
                  }}
                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                  aria-label="Remove subtask"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>
      {canManage ? (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void (async () => {
              const message = await addSubtask(task.id, draft);
              if (message) {
                setError(message);
                return;
              }
              setDraft("");
              setError(null);
            })();
          }}
        >
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add a subtask"
            className="flex-1"
          />
          <Button type="submit" size="sm" disabled={!draft.trim()}>
            <Plus className="size-3.5" />
            Add
          </Button>
        </form>
      ) : null}
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      {progress && progress.done === progress.total ? (
        <p className="mt-3 text-xs text-muted-foreground">All subtasks done — this task moves to Done.</p>
      ) : null}
    </section>
  );
}

function normalizeTask(raw: Task): Task {
  return {
    ...raw,
    history: raw.history ?? [],
    comments: raw.comments ?? [],
    subtasks: raw.subtasks ?? [],
    attachments: raw.attachments ?? [],
    tags: raw.tags ?? [],
  };
}

export function TaskPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user, tasks, moveTask, addComment } = useTasks();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const detailQuery = useJiraTaskQuery(id, Boolean(user));
  const listTask = tasks.find((item) => item.id === id);
  const task = useMemo(() => {
    const detail = detailQuery.data as Task | undefined;
    // Prefer the live store/list snapshot so subtask patches show without a refresh.
    const raw = listTask ? (detail ? { ...detail, ...listTask } : listTask) : detail;
    return raw ? normalizeTask(raw) : null;
  }, [detailQuery.data, listTask]);

  useEffect(() => {
    if (!detailQuery.data) return;
    const detail = normalizeTask(detailQuery.data as Task);
    queryClient.setQueryData(jiraKeys.tasks, (old) => {
      if (!Array.isArray(old)) return [detail];
      const exists = old.some((item) => (item as Task).id === detail.id);
      if (!exists) return [detail, ...old];
      return old.map((item) => ((item as Task).id === detail.id ? { ...(item as Task), ...detail } : item));
    });
  }, [detailQuery.data, queryClient]);
  const stageIndex = useMemo(
    () => (task ? FIXED_STAGES.findIndex((stage) => stage.id === normalizeStageId(task.stageId)) : -1),
    [task],
  );

  if (detailQuery.isPending && !listTask) {
    return (
      <AppShell title="Task">
        <p className="text-sm text-muted-foreground">Loading task…</p>
      </AppShell>
    );
  }

  if (!task || !canSeeTask(user, task)) {
    return (
      <AppShell title="Task">
        <p className="text-sm text-muted-foreground">
          That task is not in your workspace.{" "}
          <Link href="/tasks" className="font-medium text-primary">
            Back to all tasks
          </Link>
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={task.title}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {canEditTask(user, task) ? <EditTaskButton task={task} /> : null}
        </div>
      }
    >
      <div className="mb-6 overflow-x-auto">
        <ol className="flex min-w-max items-center gap-2">
          {FIXED_STAGES.map((stage, index) => {
            const active = stage.id === normalizeStageId(task.stageId);
            return (
              <li key={stage.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void (async () => {
                      const message = await moveTask(task.id, stage.id);
                      if (message) {
                        toast({
                          title: "Could not move task",
                          description: message,
                          variant: "destructive",
                        });
                      }
                    })();
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? stageTone(index) : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {stage.name}
                </button>
                {index < FIXED_STAGES.length - 1 ? <span className="text-muted-foreground">→</span> : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="grid min-w-0 gap-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Description</h2>
            <ExpandableHtml html={task.description} className="mt-2" />
          </section>

          <SubtaskPanel task={task} />

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Attachments</h2>
            <div className="mt-3">
              <AttachmentList attachments={task.attachments} editable={false} />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Comments</h2>
            <div className="mt-4">
              {task.comments.some((comment) => !comment.parentId) ? (
                <CommentList comments={task.comments} />
              ) : (
                <p className="mb-4 text-sm text-muted-foreground">No comments yet.</p>
              )}
            </div>
            <div className="mt-5 border-t border-border pt-5">
              <Label className="mb-2 block">Add a comment</Label>
              <CommentComposer
                onSubmit={async (body, attachments) =>
                  addComment(task.id, { body, parentId: null, attachments })
                }
              />
            </div>
          </section>
        </div>

        <aside className="grid gap-4 rounded-xl border border-border bg-card p-4 text-sm">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Assignee</p>
            <div className="mt-1.5">
              <UserAvatar userId={task.assigneeId} size="md" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Priority</p>
            <p className="mt-1.5">
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", priorityTone[task.priority])}>
                {task.priority}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Stage</p>
            <p className="mt-1.5">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stageTone(Math.max(0, stageIndex))}`}>
                {FIXED_STAGES.find((stage) => stage.id === normalizeStageId(task.stageId))?.name ?? "Unknown"}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Tags</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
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
          </div>
          <div className="grid gap-3 border-t border-border pt-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Start</p>
              <p className="mt-1 font-medium">{formatDateLabel(task.startDate)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Should complete by</p>
              <p className="mt-1 font-medium">{formatDateLabel(task.dueDate)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Actually completed</p>
              <p className="mt-1 font-medium">
                {task.completedAt ? formatWhen(task.completedAt) : "—"}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
