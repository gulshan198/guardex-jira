"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { AppShell } from "@/components/app-shell";
import { AttachmentList } from "@/components/attachment-list";
import { EditTaskButton } from "@/components/create-dialogs";
import { ExpandableHtml } from "@/components/expandable-text";
import { RichTextEditor, RichTextView } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { commentSchema, type CommentValues } from "@/lib/schemas";
import { UserAvatar } from "@/components/user-avatar";
import { stageTone } from "@/lib/stage-tones";
import {
  canAccessProject,
  canEditTask,
  personName,
  useTasks,
  type Attachment,
  type Comment,
} from "@/lib/task-store";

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
  onSubmit: (body: string, attachments: Attachment[]) => string | null;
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
      onSubmit={form.handleSubmit((values) => {
        const message = onSubmit(values.body, attachments);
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

export function TaskPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user, projects, tasks, moveTask, addComment } = useTasks();
  const task = tasks.find((item) => item.id === id);
  const project = projects.find((item) => item.id === task?.projectId);
  const stageIndex = useMemo(
    () => project?.stages.findIndex((stage) => stage.id === task?.stageId) ?? -1,
    [project, task],
  );

  if (!task || !project || !canAccessProject(user, project)) {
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
          <Link href={`/projects/${project.id}`} className="text-sm font-medium text-primary">
            {project.name}
          </Link>
          {canEditTask(user, task) ? <EditTaskButton task={task} /> : null}
        </div>
      }
    >
      <div className="mb-6 overflow-x-auto">
        <ol className="flex min-w-max items-center gap-2">
          {project.stages.map((stage, index) => {
            const active = stage.id === task.stageId;
            return (
              <li key={stage.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveTask(task.id, stage.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? stageTone(index) : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {stage.name}
                </button>
                {index < project.stages.length - 1 ? <span className="text-muted-foreground">→</span> : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 gap-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Description</h2>
            <ExpandableHtml html={task.description} className="mt-2" />
          </section>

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
                onSubmit={(body, attachments) => addComment(task.id, { body, parentId: null, attachments })}
              />
            </div>
          </section>
        </div>

        <aside className="grid gap-4 rounded-xl border border-border bg-card p-5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Project</p>
            <Link href={`/projects/${project.id}`} className="mt-1 block text-sm font-medium text-primary">
              {project.name}
            </Link>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Assignee</p>
            <div className="mt-1.5">
              <UserAvatar userId={task.assigneeId} size="md" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Stage</p>
            <p className="mt-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stageTone(Math.max(0, stageIndex))}`}>
                {project.stages.find((stage) => stage.id === task.stageId)?.name ?? "Unknown"}
              </span>
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
