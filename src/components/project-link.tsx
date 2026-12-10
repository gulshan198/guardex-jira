"use client";

import { cn } from "@/lib/utils";

/** Project pages are hidden for now — show the name only. */
export function ProjectLink({
  name,
  className,
}: {
  projectId?: string;
  name: string;
  className?: string;
}) {
  return <span className={cn(className)}>{name}</span>;
}
