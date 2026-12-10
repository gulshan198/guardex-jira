"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragCancelEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, CheckSquare, MessageSquare, Paperclip } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { UserAvatar } from "@/components/user-avatar";
import { stageColumnAccent, stageTone } from "@/lib/stage-tones";
import { dueStatus, priorityDot, sortTasksForBoard } from "@/lib/task-meta";
import {
  FIXED_STAGES,
  normalizeStageId,
  personName,
  subtaskProgress,
  type Project,
  type Task,
} from "@/lib/task-store";
import { cn } from "@/lib/utils";

const DONE_PREVIEW = 3;

function TaskCardContent({
  task,
  project,
  showProject,
}: {
  task: Task;
  project?: Project;
  showProject: boolean;
}) {
  const progress = subtaskProgress(task);
  const due = dueStatus(task.dueDate, normalizeStageId(task.stageId));
  const assignee = personName(task.assigneeId);
  const firstName = assignee.split(" ")[0] ?? assignee;
  const visibleTags = task.tags.slice(0, 1);
  const extraTags = Math.max(0, task.tags.length - visibleTags.length);

  return (
    <div className="grid gap-2">
      <div className="min-w-0">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-sm font-semibold leading-snug text-pretty tracking-[-0.01em]">
            {task.title}
          </h3>
          {due?.kind === "overdue" ? (
            <span className="shrink-0 rounded bg-todo px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-todo-foreground">
              Overdue
            </span>
          ) : null}
          {due?.kind === "today" ? (
            <span className="shrink-0 rounded bg-progress px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-progress-foreground">
              Today
            </span>
          ) : null}
        </div>
        {showProject && project ? (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{project.name}</p>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium capitalize text-foreground">
          <span className={cn("size-1.5 rounded-full", priorityDot[task.priority])} aria-hidden="true" />
          {task.priority}
        </span>
        {visibleTags.map((tag) => (
          <span
            key={tag}
            className="min-w-0 truncate rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
          >
            {tag}
          </span>
        ))}
        {extraTags > 0 ? (
          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            +{extraTags}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-2 border-t border-border pt-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          <UserAvatar userId={task.assigneeId} size="xs" showTooltip={false} />
          <span className="truncate text-xs text-muted-foreground" title={assignee}>
            {firstName}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          {progress ? (
            <span className="inline-flex items-center gap-1 tabular-nums" title={`${progress.done} of ${progress.total} subtasks`}>
              <CheckSquare className="size-3.5" />
              {progress.done}/{progress.total}
            </span>
          ) : null}
          {due?.kind === "upcoming" ? (
            <span className="inline-flex items-center gap-1" title={`Due ${due.label}`}>
              <CalendarDays className="size-3.5" />
              {due.label}
            </span>
          ) : null}
          {task.attachments.length > 0 ? (
            <span className="inline-flex items-center gap-1" title={`${task.attachments.length} attachments`}>
              <Paperclip className="size-3.5" />
              {task.attachments.length}
            </span>
          ) : null}
          {task.comments.length > 0 ? (
            <span className="inline-flex items-center gap-1" title={`${task.comments.length} comments`}>
              <MessageSquare className="size-3.5" />
              {task.comments.length}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DraggableCard({
  task,
  project,
  showProject,
  onOpen,
}: {
  task: Task;
  project?: Project;
  showProject: boolean;
  onOpen: (taskId: string) => void;
}) {
  const suppressClick = useRef(false);
  const due = dueStatus(task.dueDate, normalizeStageId(task.stageId));
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { type: "task", taskId: task.id, stageId: normalizeStageId(task.stageId) },
  });

  useEffect(() => {
    if (isDragging) suppressClick.current = true;
  }, [isDragging]);

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform) }} className="min-w-0">
      <article
        {...listeners}
        {...attributes}
        tabIndex={0}
        role="button"
        onClick={(event) => {
          // Ignore the click that fires right after a drag/drop.
          if (suppressClick.current || event.defaultPrevented) {
            suppressClick.current = false;
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          onOpen(task.id);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen(task.id);
          }
        }}
        className={cn(
          "min-w-0 cursor-grab rounded-xl border border-border bg-card px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow,opacity] duration-150 outline-none active:cursor-grabbing",
          "hover:shadow-[0_8px_20px_-14px_rgba(15,23,42,0.28)] focus-visible:ring-2 focus-visible:ring-ring",
          due?.kind === "overdue" && "border-l-[3px] border-l-todo-foreground",
          isDragging && "opacity-30",
        )}
      >
        <TaskCardContent task={task} project={project} showProject={showProject} />
      </article>
    </li>
  );
}

function Column({
  column,
  index,
  tasks,
  projects,
  showProject,
  onOpen,
}: {
  column: { id: string; label: string };
  index: number;
  tasks: Task[];
  projects: Project[];
  showProject: boolean;
  onOpen: (taskId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: "column", stageId: column.id } });
  const [expanded, setExpanded] = useState(false);
  const isDone = column.id === "done";
  const sorted = useMemo(() => sortTasksForBoard(tasks), [tasks]);
  const hiddenCount = isDone && !expanded ? Math.max(0, sorted.length - DONE_PREVIEW) : 0;
  const visible = hiddenCount > 0 ? sorted.slice(0, DONE_PREVIEW) : sorted;

  return (
    <motion.section
      aria-labelledby={`col-${column.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.22 }}
      className={cn(
        "flex max-h-[calc(100dvh-11rem)] min-h-0 min-w-0 flex-col rounded-xl border border-border border-t-4 bg-muted/20",
        stageColumnAccent(index),
        isOver && "border-primary/45 bg-primary/[0.05]",
      )}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 rounded-t-[0.65rem] border-b border-border/80 bg-muted/50 px-2.5 py-2 backdrop-blur-sm">
        <h2 id={`col-${column.id}`} className="truncate text-sm font-semibold tracking-tight">
          {column.label}
        </h2>
        <p className={cn("rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", stageTone(index))}>
          {sorted.length}
        </p>
      </div>
      <ul ref={setNodeRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
        {visible.length === 0 ? (
          <li className="rounded-lg border border-dashed border-border/80 bg-card/40 px-3 py-8 text-center text-sm text-muted-foreground">
            Drop tasks here
          </li>
        ) : (
          visible.map((task) => (
            <DraggableCard
              key={task.id}
              task={task}
              project={projects.find((item) => item.id === task.projectId)}
              showProject={showProject}
              onOpen={onOpen}
            />
          ))
        )}
        {hiddenCount > 0 ? (
          <li>
            <button
              type="button"
              className="w-full rounded-lg px-2 py-2 text-xs font-medium text-primary hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => setExpanded(true)}
            >
              Show {hiddenCount} more
            </button>
          </li>
        ) : null}
        {isDone && expanded && sorted.length > DONE_PREVIEW ? (
          <li>
            <button
              type="button"
              className="w-full rounded-lg px-2 py-2 text-xs font-medium text-muted-foreground hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => setExpanded(false)}
            >
              Show less
            </button>
          </li>
        ) : null}
      </ul>
    </motion.section>
  );
}

export function KanbanBoard({
  tasks,
  projects,
  columns = FIXED_STAGES.map((stage) => ({ id: stage.id, label: stage.name })),
  columnId = (task) => normalizeStageId(task.stageId),
  showProject,
  onMove,
  onOpenTask,
}: {
  tasks: Task[];
  projects: Project[];
  columns?: { id: string; label: string }[];
  columnId?: (task: Task) => string;
  showProject: boolean;
  onMove: (id: string, columnId: string) => void;
  onOpenTask?: (taskId: string) => void;
  onStage?: (id: string, stageId: string) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const ignoreOpenUntil = useRef(0);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 10 } }));
  const activeTask = tasks.find((task) => task.id === activeId);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function suppressNextCardClick() {
    // Pointerup after a drag still synthesizes a click — block preview open briefly.
    ignoreOpenUntil.current = Date.now() + 250;
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    suppressNextCardClick();
    setActiveId(null);
    if (!over) return;
    const taskId = String(active.id);
    const overId = String(over.id);
    const nextStage = columns.some((column) => column.id === overId)
      ? overId
      : normalizeStageId(tasks.find((task) => task.id === overId)?.stageId ?? "");
    if (!nextStage) return;
    const current = normalizeStageId(tasks.find((task) => task.id === taskId)?.stageId ?? "");
    if (current === nextStage) return;
    onMove(taskId, nextStage);
  }

  function handleDragCancel(_event: DragCancelEvent) {
    suppressNextCardClick();
    setActiveId(null);
  }

  function handleOpen(taskId: string) {
    if (Date.now() < ignoreOpenUntil.current) return;
    onOpenTask?.(taskId);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="w-full min-w-0">
        <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {columns.map((column, index) => (
            <Column
              key={column.id}
              column={column}
              index={index}
              tasks={tasks.filter((task) => columnId(task) === column.id)}
              projects={projects}
              showProject={showProject}
              onOpen={handleOpen}
            />
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-64 rotate-1 rounded-xl border border-border bg-card px-3 py-2.5 shadow-lg">
            <TaskCardContent
              task={activeTask}
              project={projects.find((item) => item.id === activeTask.projectId)}
              showProject={showProject}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
