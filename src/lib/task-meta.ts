export type Priority = "low" | "medium" | "high" | "urgent";

export const priorityTone: Record<Priority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-progress text-progress-foreground",
  high: "bg-todo text-todo-foreground",
  urgent: "bg-primary/15 text-primary",
};

export function formatDateLabel(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function formatShortDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(date);
}

export const priorityDot: Record<Priority, string> = {
  low: "bg-muted-foreground/50",
  medium: "bg-progress-foreground",
  high: "bg-todo-foreground",
  urgent: "bg-primary",
};

export const priorityRank: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function parseDay(value: string) {
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function dueStatus(dueDate: string | null | undefined, stageId?: string | null) {
  if (!dueDate) return null;
  if (stageId === "done") return { kind: "done" as const, label: formatShortDate(dueDate) };
  const due = parseDay(dueDate);
  if (!due) return null;
  const today = startOfToday();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diff = Math.round((dueDay.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return { kind: "overdue" as const, label: "Overdue" };
  if (diff === 0) return { kind: "today" as const, label: "Today" };
  return { kind: "upcoming" as const, label: formatShortDate(dueDate) };
}

export function sortTasksForBoard<T extends { priority: Priority; dueDate: string | null }>(tasks: T[]) {
  return [...tasks].sort((a, b) => {
    const byPriority = priorityRank[a.priority] - priorityRank[b.priority];
    if (byPriority !== 0) return byPriority;
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}
