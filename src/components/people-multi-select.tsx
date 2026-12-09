"use client";

import { Check, ChevronsUpDown, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { users, type User } from "@/lib/task-store";
import { cn } from "@/lib/utils";

export function PeopleMultiSelect({
  value,
  onChange,
  lockedIds = [],
  people = users,
  placeholder = "Select people",
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  lockedIds?: string[];
  people?: User[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = people.filter((person) => value.includes(person.id));

  function toggle(id: string) {
    if (lockedIds.includes(id)) return;
    if (value.includes(id)) onChange(value.filter((item) => item !== id));
    else onChange([...value, id]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-auto min-h-10 w-full justify-between px-3 py-2 font-normal"
        >
          <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {selected.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              selected.map((person) => (
                <span
                  key={person.id}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                >
                  {person.name}
                  {!lockedIds.includes(person.id) ? (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Remove ${person.name}`}
                      className="rounded-full hover:bg-primary/20"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggle(person.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          toggle(person.id);
                        }
                      }}
                    >
                      <X className="size-3" />
                    </span>
                  ) : null}
                </span>
              ))
            )}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-1">
        <ul className="max-h-56 overflow-y-auto">
          {people.map((person) => {
            const checked = value.includes(person.id);
            const locked = lockedIds.includes(person.id);
            return (
              <li key={person.id}>
                <button
                  type="button"
                  disabled={locked && checked}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm hover:bg-muted",
                    locked && checked && "opacity-70",
                  )}
                  onClick={() => toggle(person.id)}
                >
                  <Check className={cn("size-4", checked ? "opacity-100" : "opacity-0")} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{person.name}</span>
                    <span className="block text-xs capitalize text-muted-foreground">
                      {locked ? "Lead" : person.role}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
