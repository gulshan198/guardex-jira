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
