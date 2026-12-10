"use client";

import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");
  const selected = people.filter((person) => value.includes(person.id));
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return people;
    return people.filter(
      (person) =>
        person.name.toLowerCase().includes(needle) ||
        person.email.toLowerCase().includes(needle) ||
        person.role.toLowerCase().includes(needle),
    );
  }, [people, query]);

  function toggle(id: string) {
    if (lockedIds.includes(id)) return;
    if (value.includes(id)) onChange(value.filter((item) => item !== id));
    else onChange([...value, id]);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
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
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <div className="border-b border-border p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              className="h-9 pl-8"
              autoFocus
            />
          </div>
        </div>
        <ul className="max-h-56 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <li className="px-2 py-6 text-center text-sm text-muted-foreground">No people match “{query.trim()}”.</li>
          ) : (
            filtered.map((person) => {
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
                      <span className="block text-xs text-muted-foreground">
                        {person.email}
                        <span className="mx-1">·</span>
                        <span className="capitalize">{locked ? "Lead" : person.role}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
