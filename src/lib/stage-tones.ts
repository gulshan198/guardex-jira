export const stageTones = [
  "bg-todo text-todo-foreground ring-1 ring-todo-foreground/20",
  "bg-progress text-progress-foreground ring-1 ring-progress-foreground/25",
  "bg-review text-review-foreground ring-1 ring-review-foreground/25",
  "bg-done text-done-foreground ring-1 ring-done-foreground/25",
] as const;

export const stageColumnAccents = [
  "border-t-todo-foreground/70",
  "border-t-progress-foreground/70",
  "border-t-review-foreground/70",
  "border-t-done-foreground/70",
] as const;

export function stageTone(index: number) {
  return stageTones[((index % stageTones.length) + stageTones.length) % stageTones.length];
}

export function stageColumnAccent(index: number) {
  return stageColumnAccents[((index % stageColumnAccents.length) + stageColumnAccents.length) % stageColumnAccents.length];
}
