"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ListTodo, Paperclip, Pencil, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEventHandler, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { AttachmentList } from "@/components/attachment-list";
import { RichTextEditor } from "@/components/rich-text";
import { SearchableSelect } from "@/components/searchable-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { priorityDot, priorityTone } from "@/lib/task-meta";
import { taskSchema, type TaskValues } from "@/lib/schemas";
import {
  canAccessProject,
  PRIORITY_OPTIONS,
  TAG_OPTIONS,
  users,
  useTaskStore,
  useTasks,
  type Attachment,
  type Priority,
  type Stage,
  type Task,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

function FormSurface({
  open,
  onOpenChange,
  mode,
  title,
  description,
  children,
  footer,
  onSubmit,
  contentClassName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "dialog" | "drawer";
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  contentClassName?: string;
}) {
  const handleSubmit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    onSubmit?.(event);
  };

  if (mode === "drawer") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className={contentClassName}>
          <form className="flex h-full min-h-0 flex-col" onSubmit={handleSubmit}>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{description}</SheetDescription>
            </SheetHeader>
            <SheetBody className="space-y-0">{children}</SheetBody>
            <SheetFooter>{footer}</SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[min(92dvh,52rem)] w-[min(100%-1.5rem,42rem)] flex-col gap-0 overflow-hidden p-0",
          contentClassName,
        )}
      >
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
          <DialogHeader className="shrink-0 border-b border-border px-6 py-5 pr-12">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">{footer}</DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FormSection({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("grid gap-3", className)}>
      <div className="flex items-center gap-2">
        {icon ? <span className="text-muted-foreground">{icon}</span> : null}
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function TaskFormDialog({
  open,
  onOpenChange,
  projectId,
  task,
  mode = "dialog",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string;
  task?: Task;
  mode?: "dialog" | "drawer";
}) {
  const { user, projects, createTask, updateTask } = useTasks();
  const staff = useTaskStore((state) => state.staff);
  const visible = projects.filter((project) => canAccessProject(user, project));
  const [attachments, setAttachments] = useState<Attachment[]>(task?.attachments ?? []);
  const [subtasks, setSubtasks] = useState(task?.subtasks ?? []);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const defaultProjectId = task?.projectId ?? projectId ?? visible[0]?.id ?? "";
  const people = (staff.length ? staff : users).filter((person) => person.role === "user");
  const defaultAssigneeId = task?.assigneeId ?? people[0]?.id ?? user?.id ?? "";

  const defaults = useMemo<TaskValues>(
    () => ({
      title: task?.title ?? "",
      description: task?.description ?? "",
      projectId: defaultProjectId,
      assigneeId: defaultAssigneeId,
      stageId: task?.stageId ?? "todo",
      priority: task?.priority ?? "medium",
      tags: task?.tags ?? [],
      startDate: task?.startDate ?? "",
      dueDate: task?.dueDate ?? "",
    }),
    [task, defaultProjectId, defaultAssigneeId],
  );

  const form = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: defaults,
  });

  const selectedTags = form.watch("tags");
  const selectedPriority = form.watch("priority");
  const projectOptions = visible.map((item) => ({
    value: item.id,
    label: item.name,
    description: item.status,
  }));
  const peopleOptions = people.map((person) => ({
    value: person.id,
    label: person.name,
    description: person.email,
  }));

  const resetAll = () => {
    form.reset(defaults);
    setAttachments(task?.attachments ?? []);
    setSubtasks(task?.subtasks ?? []);
    setSubtaskDraft("");
    setError(null);
    setSaving(false);
  };

  useEffect(() => {
    if (!open) return;
    resetAll();
    // Reset only when the dialog opens (or the edited task identity changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional open-driven reset
  }, [open, task?.id]);

  if (!user) return null;

  const close = () => {
    if (saving) return;
    onOpenChange(false);
  };

  const addSubtaskDraft = () => {
    const title = subtaskDraft.trim();
    if (!title) return;
    setSubtasks((prev) => [...prev, { id: `sub-${Date.now()}`, title, done: false }]);
    setSubtaskDraft("");
  };

  const submit = form.handleSubmit(async (values) => {
    setSaving(true);
    setError(null);
    const payload = {
      title: values.title,
      description: values.description,
      projectId: values.projectId,
      assigneeId: user.role === "user" ? user.id : values.assigneeId,
      stageId: task ? values.stageId : "todo",
      priority: values.priority,
      tags: values.tags,
      startDate: values.startDate || null,
      dueDate: values.dueDate || null,
      attachments,
      subtasks,
    };
    const message = task ? await updateTask(task.id, payload) : await createTask(payload);
    setSaving(false);
    if (message) {
      setError(message);
      return;
    }
    if (!task) resetAll();
    close();
  });

  return (
    <FormSurface
      open={open}
      onOpenChange={(next) => {
        if (!next && saving) return;
        if (!next && !task) resetAll();
        onOpenChange(next);
      }}
      mode={mode}
      onSubmit={() => void submit()}
      title={task ? "Edit task" : "New task"}
      description={
        task
          ? "Update details, checklist, and files. Stage stays where the board put it."
          : "Starts in To do. Add the essentials first — checklist and files are optional."
      }
      footer={
        <>
          <Button type="button" variant="ghost" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (task ? "Saving…" : "Creating…") : task ? "Save task" : "Create task"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <div className="grid gap-3">
          <Field label="Title" htmlFor="task-title" error={form.formState.errors.title?.message}>
            <Input
              id="task-title"
              autoFocus={!task}
              placeholder="Short, action-oriented title"
              {...form.register("title")}
            />
          </Field>
          <Field label="Description">
            <Controller
              control={form.control}
              name="description"
              render={({ field }) => (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Context, acceptance notes, links…"
                />
              )}
            />
          </Field>
          <Field
            label="Project"
            htmlFor="task-project"
            error={form.formState.errors.projectId?.message}
          >
            <Controller
              control={form.control}
              name="projectId"
              render={({ field }) => (
                <SearchableSelect
                  id="task-project"
                  value={field.value || ""}
                  onChange={field.onChange}
                  options={projectOptions}
                  placeholder="Search projects…"
                  searchPlaceholder="Type a project name"
                  emptyText="No projects match."
                />
              )}
            />
          </Field>
          {user.role === "admin" ? (
            <Field label="Assign to" htmlFor="task-assignee">
              <Controller
                control={form.control}
                name="assigneeId"
                render={({ field }) => (
                  <SearchableSelect
                    id="task-assignee"
                    value={field.value || ""}
                    onChange={field.onChange}
                    options={peopleOptions}
                    placeholder="Search people…"
                    searchPlaceholder="Type a name or email"
                    emptyText="No people match."
                  />
                )}
              />
            </Field>
          ) : (
            <Field label="Assign to">
              <p className="flex h-10 items-center rounded-md border border-border bg-muted/40 px-3 text-sm">
                {user.name}
              </p>
            </Field>
          )}
          <Field label="Priority">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Priority">
              {PRIORITY_OPTIONS.map((priority) => {
                const active = selectedPriority === priority;
                return (
                  <button
                    key={priority}
                    type="button"
                    onClick={() => form.setValue("priority", priority as Priority, { shouldValidate: true })}
                    className={cn(
                      "inline-flex h-10 items-center justify-center gap-1.5 rounded-md border text-xs font-semibold capitalize transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active
                        ? cn("border-transparent", priorityTone[priority])
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", priorityDot[priority])} />
                    {priority}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Start date" htmlFor="task-start">
              <Input id="task-start" type="date" {...form.register("startDate")} />
            </Field>
            <Field label="Due date" htmlFor="task-due">
              <Input id="task-due" type="date" {...form.register("dueDate")} />
            </Field>
          </div>
          <Field label="Tags">
            <div className="flex flex-wrap gap-1.5">
              {TAG_OPTIONS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? selectedTags.filter((item) => item !== tag)
                        : [...selectedTags, tag];
                      form.setValue("tags", next, { shouldValidate: true });
                    }}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className="border-t border-border" />


        <FormSection title="Subtasks" icon={<ListTodo className="size-3.5" />}>
          {subtasks.length > 0 ? (
            <ul className="overflow-hidden rounded-lg border border-border">
              {subtasks.map((sub, index) => (
                <li
                  key={sub.id}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 text-sm",
                    index > 0 && "border-t border-border",
                  )}
                >
                  <span className="size-4 shrink-0 rounded border border-input bg-background" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{sub.title}</span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 shrink-0"
                    aria-label={`Remove ${sub.title}`}
                    onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== sub.id))}
                  >
                    <X className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Break the work into checklist items.</p>
          )}
          <div className="flex gap-2">
            <Input
              value={subtaskDraft}
              onChange={(event) => setSubtaskDraft(event.target.value)}
              placeholder="Add a subtask"
              aria-label="Add a subtask"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSubtaskDraft();
                }
              }}
            />
            <Button type="button" variant="outline" className="shrink-0" onClick={addSubtaskDraft}>
              <Plus className="size-3.5" />
              Add
            </Button>
          </div>
        </FormSection>

        <FormSection title="Attachments" icon={<Paperclip className="size-3.5" />}>
          <AttachmentList attachments={attachments} onChange={setAttachments} />
        </FormSection>

        {error ? (
          <p role="alert" className="rounded-md border border-destructive/30 bg-todo px-3 py-2 text-sm text-todo-foreground">
            {error}
          </p>
        ) : null}
      </div>
    </FormSurface>
  );
}

export function CreateTaskButton({ projectId }: { projectId?: string }) {
  const { user, projects } = useTasks();
  const [open, setOpen] = useState(false);
  if (!user || user.role !== "admin") return null;
  const visible = projects.filter((project) => canAccessProject(user, project));
  return (
    <>
      <Button type="button" size="sm" className="h-9" onClick={() => setOpen(true)} disabled={visible.length === 0}>
        New task
      </Button>
      <TaskFormDialog open={open} onOpenChange={setOpen} projectId={projectId} />
    </>
  );
}

export function EditTaskButton({ task }: { task: Task }) {
  const { user } = useTasks();
  const [open, setOpen] = useState(false);
  if (!user || user.role !== "admin") return null;
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Pencil className="size-3.5" />
        Edit
      </Button>
      <TaskFormDialog open={open} onOpenChange={setOpen} task={task} mode="drawer" />
    </>
  );
}

export function StageChipMenu({
  value,
  label,
  stages,
  onChange,
  toneClass,
}: {
  value: string;
  label: string;
  stages: Stage[];
  onChange: (stageId: string) => void;
  toneClass: string;
}) {
  const current = stages.find((stage) => stage.id === value)?.name ?? "Stage";
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={`Move ${label} to`}
        className={`h-7 w-auto min-w-max gap-1 whitespace-nowrap rounded-full border-0 px-2.5 text-xs font-semibold shadow-none ${toneClass}`}
      >
        <SelectValue>
          <span className="whitespace-nowrap">{current}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {stages.map((stage) => (
          <SelectItem key={stage.id} value={stage.id}>
            {stage.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
