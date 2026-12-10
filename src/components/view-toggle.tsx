"use client";

import { LayoutGrid, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type BoardView = "board" | "table";

export function ViewToggle({
  value,
  onChange,
}: {
  value: BoardView;
  onChange: (value: BoardView) => void;
}) {
  return (
    <div className="inline-flex h-9 items-center rounded-lg border border-border bg-card p-0.5">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={cn("h-8 gap-1.5 px-2.5 focus-visible:ring-2 focus-visible:ring-ring", value === "board" && "bg-muted")}
        onClick={() => onChange("board")}
        aria-pressed={value === "board"}
      >
        <LayoutGrid className="size-3.5" />
        Board
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={cn("h-8 gap-1.5 px-2.5 focus-visible:ring-2 focus-visible:ring-ring", value === "table" && "bg-muted")}
        onClick={() => onChange("table")}
        aria-pressed={value === "table"}
      >
        <Table2 className="size-3.5" />
        Table
      </Button>
    </div>
  );
}
