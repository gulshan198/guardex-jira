"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FIXED_STAGES, PRIORITY_OPTIONS, TAG_OPTIONS, users, type Priority, type Project } from "@/lib/task-store";
import { cn } from "@/lib/utils";

export type TaskFilterState = {
  query: string;
  projectId: string;
  assigneeId: string;
  stageId: string;
  priority: string;
  tag: string;
};

export const emptyTaskFilters: TaskFilterState = {
  query: "",
  projectId: "all",
  assigneeId: "all",
  stageId: "all",
  priority: "all",
  tag: "all",
};

export function countActiveFilters(filters: TaskFilterState, options?: { ignoreStage?: boolean }) {
  return [
    filters.query.trim(),
    filters.projectId !== "all",
    filters.assigneeId !== "all",
    !options?.ignoreStage && filters.stageId !== "all",
    filters.priority !== "all",
    filters.tag !== "all",
  ].filter(Boolean).length;
}

const triggerClass =
  "h-9 min-w-[7.5rem] w-auto max-w-[10.5rem] shrink-0 bg-background focus-visible:ring-2 focus-visible:ring-ring";

export function TaskFilters({
  value,
  onChange,
  projects,
  showProject = true,
  showStage = true,
  peopleIds,
  className,
}: {
  value: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  projects: Project[];
  showProject?: boolean;
  showStage?: boolean;
  peopleIds?: string[];
  className?: string;
}) {
  const people = peopleIds
    ? users.filter((person) => peopleIds.includes(person.id))
    : users.filter((person) =>
        projects.some((project) => project.memberIds.includes(person.id) || project.leadId === person.id),
      );

  const activeCount = countActiveFilters(value, { ignoreStage: !showStage });

  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-2.5", className)}>
      <div className="relative min-w-[11rem] flex-1 basis-[11rem] sm:max-w-[15rem] sm:flex-none">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value.query}
          onChange={(event) => onChange({ ...value, query: event.target.value })}
          placeholder="Search"
          className="h-9 bg-background pl-8 focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Search tasks"
        />
      </div>
      {showProject ? (
        <Select value={value.projectId} onValueChange={(projectId) => onChange({ ...value, projectId })}>
          <SelectTrigger className={triggerClass} aria-label="Filter by project">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <Select value={value.assigneeId} onValueChange={(assigneeId) => onChange({ ...value, assigneeId })}>
        <SelectTrigger className={triggerClass} aria-label="Filter by assignee">
          <SelectValue placeholder="Assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All people</SelectItem>
          {people.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {showStage ? (
        <Select value={value.stageId} onValueChange={(stageId) => onChange({ ...value, stageId })}>
          <SelectTrigger className={triggerClass} aria-label="Filter by stage">
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {FIXED_STAGES.map((stage) => (
              <SelectItem key={stage.id} value={stage.id}>
                {stage.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <Select value={value.priority} onValueChange={(priority) => onChange({ ...value, priority })}>
        <SelectTrigger className={triggerClass} aria-label="Filter by priority">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All priorities</SelectItem>
          {PRIORITY_OPTIONS.map((priority) => (
            <SelectItem key={priority} value={priority}>
              {priority.charAt(0).toUpperCase() + priority.slice(1)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={value.tag} onValueChange={(tag) => onChange({ ...value, tag })}>
        <SelectTrigger className={triggerClass} aria-label="Filter by tag">
          <SelectValue placeholder="Tag" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All tags</SelectItem>
          {TAG_OPTIONS.map((tag) => (
            <SelectItem key={tag} value={tag}>
              {tag}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {activeCount > 0 ? (
        <button
          type="button"
          className="h-9 shrink-0 px-1 text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => onChange(emptyTaskFilters)}
        >
          Clear filters
        </button>
      ) : null}
    </div>
  );
}

export function applyTaskFilters<
  T extends {
    title: string;
    description: string;
    projectId: string;
    assigneeId: string;
    stageId: string;
    priority: Priority;
    tags: string[];
  },
>(tasks: T[], filters: TaskFilterState) {
  const query = filters.query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (filters.projectId !== "all" && task.projectId !== filters.projectId) return false;
    if (filters.assigneeId !== "all" && task.assigneeId !== filters.assigneeId) return false;
    if (filters.stageId !== "all" && task.stageId !== filters.stageId) return false;
    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.tag !== "all" && !task.tags.includes(filters.tag)) return false;
    if (!query) return true;
    return (
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.tags.some((tag) => tag.includes(query))
    );
  });
}

export function filtersFromSearchParams(params: URLSearchParams): TaskFilterState {
  return {
    query: params.get("q") ?? "",
    projectId: params.get("project") ?? "all",
    assigneeId: params.get("person") ?? "all",
    stageId: params.get("stage") ?? "all",
    priority: params.get("priority") ?? "all",
    tag: params.get("tag") ?? "all",
  };
}

export function searchParamsFromFilters(filters: TaskFilterState) {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.projectId !== "all") params.set("project", filters.projectId);
  if (filters.assigneeId !== "all") params.set("person", filters.assigneeId);
  if (filters.stageId !== "all") params.set("stage", filters.stageId);
  if (filters.priority !== "all") params.set("priority", filters.priority);
  if (filters.tag !== "all") params.set("tag", filters.tag);
  return params;
}
