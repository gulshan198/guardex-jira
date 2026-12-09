"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { AttachmentList } from "@/components/attachment-list";
import { PeopleMultiSelect } from "@/components/people-multi-select";
import { RichTextEditor } from "@/components/rich-text";
import { StageListEditor } from "@/components/stage-list-editor";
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
import { projectSchema, taskSchema, type ProjectValues, type TaskValues } from "@/lib/schemas";
import {
  canAccessProject,
  PRIORITY_OPTIONS,
  TAG_OPTIONS,
  users,
  useTasks,
  type Attachment,
  type Project,
  type Stage,
  type Task,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

const defaultStages = [
  { name: "To do" },
  { name: "In progress" },
  { name: "Done" },
];

function FormSurface({
  open,
  onOpenChange,
  mode,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "dialog" | "drawer";
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  if (mode === "drawer") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent>
          <form className="flex h-full flex-col" onSubmit={(event) => event.preventDefault()}>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{description}</SheetDescription>
            </SheetHeader>
            <SheetBody>{children}</SheetBody>
            <SheetFooter>{footer}</SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={(event) => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="mt-4">{children}</div>
          <DialogFooter className="mt-5">{footer}</DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  mode = "dialog",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
  mode?: "dialog" | "drawer";
}) {
  const { user, tasks, createProject, updateProject } = useTasks();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    values: project
      ? {
          name: project.name,
          description: project.description,
          leadId: project.leadId,
          memberIds: project.memberIds,
          stages: project.stages.map((stage) => ({ id: stage.id, name: stage.name })),
        }
      : {
          name: "",
          description: "",
          leadId: user?.id ?? users[0].id,
          memberIds: users.map((person) => person.id),
          stages: defaultStages,
        },
  });

  const leadId = form.watch("leadId");
  const memberIds = form.watch("memberIds");
  const lockedStageIds = useMemo(() => {
    if (!project) return [];
    return project.stages
      .filter((stage) => tasks.some((task) => task.projectId === project.id && task.stageId === stage.id))
      .map((stage) => stage.id);
  }, [project, tasks]);

  if (user?.role !== "manager") return null;

  const submit = form.handleSubmit((values) => {
    const payload = {
      ...values,
      memberIds: [...new Set([values.leadId, ...values.memberIds])],
    };
    const message = project ? updateProject(project.id, payload) : createProject(payload);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    onOpenChange(false);
  });

  return (
    <FormSurface
      open={open}
      onOpenChange={onOpenChange}
      mode={mode}
      title={project ? "Edit project" : "New project"}
      description="Set who can open it, and the ordered stages its tasks move through."
      footer={
        <>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void submit()}>
            {project ? "Save project" : "Create project"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="project-name">Name</Label>
          <Input id="project-name" {...form.register("name")} />
          {form.formState.errors.name ? (
            <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label>Description</Label>
          <Controller
            control={form.control}
            name="description"
            render={({ field }) => (
              <RichTextEditor value={field.value} onChange={field.onChange} placeholder="What is this project for?" />
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="project-lead">Lead</Label>
          <Controller
            control={form.control}
            name="leadId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(next) => {
                  field.onChange(next);
                  if (!memberIds.includes(next)) {
                    form.setValue("memberIds", [...memberIds, next], { shouldValidate: true });
                  }
                }}
              >
                <SelectTrigger id="project-lead">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name} · {person.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label>Who can access this project</Label>
          <Controller
            control={form.control}
            name="memberIds"
            render={({ field }) => (
              <PeopleMultiSelect
                value={field.value}
                lockedIds={[leadId]}
                onChange={(ids) => field.onChange([...new Set([leadId, ...ids])])}
              />
            )}
          />
          {form.formState.errors.memberIds ? (
            <p className="text-sm text-destructive">{form.formState.errors.memberIds.message}</p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label>Task stages</Label>
          <Controller
            control={form.control}
            name="stages"
            render={({ field }) => (
              <StageListEditor value={field.value} onChange={field.onChange} lockedIds={lockedStageIds} />
            )}
          />
          {form.formState.errors.stages ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.stages.message || form.formState.errors.stages.root?.message}
            </p>
          ) : null}
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </FormSurface>
  );
}

export function CreateProjectButton() {
  const { user } = useTasks();
  const [open, setOpen] = useState(false);
  if (user?.role !== "manager") return null;
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        New project
      </Button>
      <ProjectFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function EditProjectButton({ project }: { project: Project }) {
  const { user } = useTasks();
  const [open, setOpen] = useState(false);
  if (user?.role !== "manager") return null;
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Pencil className="size-3.5" />
        Edit
      </Button>
      <ProjectFormDialog open={open} onOpenChange={setOpen} project={project} mode="drawer" />
    </>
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
  const visible = projects.filter((project) => canAccessProject(user, project));
  const [attachments, setAttachments] = useState<Attachment[]>(task?.attachments ?? []);
  const [error, setError] = useState<string | null>(null);

  const defaultProjectId = task?.projectId ?? projectId ?? visible[0]?.id ?? "";
  const defaultProject = visible.find((item) => item.id === defaultProjectId) ?? visible[0];

  const form = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    values: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      projectId: defaultProjectId,
      assigneeId: task?.assigneeId ?? user?.id ?? "",
      stageId: task?.stageId ?? defaultProject?.stages[0]?.id ?? "",
      priority: task?.priority ?? "medium",
      tags: task?.tags ?? [],
      startDate: task?.startDate ?? "",
      dueDate: task?.dueDate ?? "",
    },
  });

  const chosenProjectId = form.watch("projectId");
  const selectedTags = form.watch("tags");
  const project = visible.find((item) => item.id === chosenProjectId) ?? visible[0];
  const people = users.filter(
    (person) => project && (project.memberIds.includes(person.id) || project.leadId === person.id),
  );

  if (!user) return null;

  const submit = form.handleSubmit((values) => {
    const payload = {
      title: values.title,
      description: values.description,
      projectId: values.projectId,
      assigneeId: user.role === "member" ? user.id : values.assigneeId,
      stageId: values.stageId,
      priority: values.priority,
      tags: values.tags,
      startDate: values.startDate || null,
      dueDate: values.dueDate || null,
      attachments,
    };
    const message = task ? updateTask(task.id, payload) : createTask(payload);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    onOpenChange(false);
  });

  return (
    <FormSurface
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) {
          setAttachments(task?.attachments ?? []);
          setError(null);
        }
      }}
      mode={mode}
      title={task ? "Edit task" : "New task"}
      description={
        user.role === "member"
          ? "This task is assigned to you."
          : "Assign it to someone who can open this project."
      }
      footer={
        <>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void submit()}>
            {task ? "Save task" : "Create task"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="task-title">Title</Label>
          <Input id="task-title" {...form.register("title")} />
          {form.formState.errors.title ? (
            <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <Label>Description</Label>
          <Controller
            control={form.control}
            name="description"
            render={({ field }) => (
              <RichTextEditor value={field.value} onChange={field.onChange} placeholder="What needs to be done?" />
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="task-project">Project</Label>
          <Controller
            control={form.control}
            name="projectId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(next) => {
                  field.onChange(next);
                  const match = visible.find((item) => item.id === next);
                  form.setValue("stageId", match?.stages[0]?.id ?? "");
                  const assignee = form.getValues("assigneeId");
                  if (
                    user.role === "manager" &&
                    match &&
                    assignee !== match.leadId &&
                    !match.memberIds.includes(assignee || "")
                  ) {
                    form.setValue("assigneeId", match.leadId);
                  }
                }}
                disabled={Boolean(projectId) && !task}
              >
                <SelectTrigger id="task-project">
                  <SelectValue placeholder="Choose a project" />
                </SelectTrigger>
                <SelectContent>
                  {visible.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="task-stage">Stage</Label>
          <Controller
            control={form.control}
            name="stageId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="task-stage">
                  <SelectValue placeholder="Choose a stage" />
                </SelectTrigger>
                <SelectContent>
                  {(project?.stages ?? []).map((stage) => (
                    <SelectItem key={stage.id} value={stage.id}>
                      {stage.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        {user.role === "manager" ? (
          <div className="grid gap-1.5">
            <Label htmlFor="task-assignee">Assign to</Label>
            <Controller
              control={form.control}
              name="assigneeId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="task-assignee">
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {people.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.name} · {person.role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        ) : (
          <p className="text-sm">Assigned to {user.name}</p>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="task-priority">Priority</Label>
          <Controller
            control={form.control}
            name="priority"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="task-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label>Tags</Label>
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
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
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
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="task-start">Start date</Label>
            <Input id="task-start" type="date" {...form.register("startDate")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="task-due">Should complete by</Label>
            <Input id="task-due" type="date" {...form.register("dueDate")} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label>Attachments</Label>
          <AttachmentList attachments={attachments} onChange={setAttachments} />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </FormSurface>
  );
}

export function CreateTaskButton({ projectId }: { projectId?: string }) {
  const { user, projects } = useTasks();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const visible = projects.filter((project) => canAccessProject(user, project));
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} disabled={visible.length === 0}>
        New task
      </Button>
      <TaskFormDialog open={open} onOpenChange={setOpen} projectId={projectId} />
    </>
  );
}

export function EditTaskButton({ task }: { task: Task }) {
  const { user } = useTasks();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  if (user.role === "member" && task.assigneeId !== user.id) return null;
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
        className={`h-7 w-auto gap-1 rounded-full border-0 px-2.5 text-xs font-semibold shadow-none ${toneClass}`}
      >
        <SelectValue>{current}</SelectValue>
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
