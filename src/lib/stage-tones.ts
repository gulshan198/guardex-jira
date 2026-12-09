export const stageTones = [
  "bg-todo text-todo-foreground",
  "bg-progress text-progress-foreground",
  "bg-done text-done-foreground",
] as const;

export function stageTone(index: number) {
  return stageTones[((index % stageTones.length) + stageTones.length) % stageTones.length];
}
