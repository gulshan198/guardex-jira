"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StageInput } from "@/lib/task-store";

export function StageListEditor({
  value,
  onChange,
  lockedIds = [],
}: {
  value: StageInput[];
  onChange: (stages: StageInput[]) => void;
  lockedIds?: string[];
}) {
  function update(index: number, name: string) {
    onChange(value.map((stage, itemIndex) => (itemIndex === index ? { ...stage, name } : stage)));
  }

  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= value.length) return;
    const copy = [...value];
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item);
    onChange(copy);
  }

  function remove(index: number) {
    const stage = value[index];
    if (stage.id && lockedIds.includes(stage.id)) return;
    if (value.length === 1) return;
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="grid gap-2">
      {value.map((stage, index) => {
        const locked = Boolean(stage.id && lockedIds.includes(stage.id));
        return (
          <div key={stage.id ?? `new-${index}`} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</span>
            <Input
              aria-label={`Stage ${index + 1}`}
              value={stage.name}
              onChange={(event) => update(index, event.target.value)}
              className="h-8"
              placeholder="Stage name"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 shrink-0"
              disabled={index === 0}
              onClick={() => move(index, -1)}
              aria-label="Move stage up"
            >
              <ArrowUp className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 shrink-0"
              disabled={index === value.length - 1}
              onClick={() => move(index, 1)}
              aria-label="Move stage down"
            >
              <ArrowDown className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 shrink-0"
              disabled={value.length === 1 || locked}
              onClick={() => remove(index)}
              aria-label={locked ? "Stage still has tasks" : "Remove stage"}
              title={locked ? "Move tasks out of this stage first" : "Remove stage"}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => onChange([...value, { name: "" }])}
      >
        <Plus className="size-3.5" />
        Add stage
      </Button>
    </div>
  );
}
