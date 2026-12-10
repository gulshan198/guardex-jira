"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { CreateProjectButton } from "@/components/create-dialogs";
import { ClampedText } from "@/components/expandable-text";
import { AvatarGroup } from "@/components/user-avatar";
import { stageTone } from "@/lib/stage-tones";
import { canAccessProject, FIXED_STAGES, normalizeStageId, useTasks } from "@/lib/task-store";
import { stripHtml } from "@/lib/schemas";

export default function ProjectsPage() {
  const { user, projects, tasks } = useTasks();
  const visible = projects.filter((project) => canAccessProject(user, project));

  return (
    <AppShell title="Projects" action={<CreateProjectButton />}>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-sm text-muted-foreground">
          {user?.role === "manager" ? "No projects yet. Create the first one." : "No projects are shared with you."}
        </p>
      ) : (
        <ul className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
          {visible.map((project) => {
            const mine = tasks.filter((task) => task.projectId === project.id);
            return (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5 shadow-[0_4px_20px_-4px_hsl(220_9%_15%/0.12)] transition-colors hover:border-primary/40"
                >
                  <h2 className="text-lg font-semibold tracking-[-0.02em]">{project.name}</h2>
                  <ClampedText text={stripHtml(project.description)} max={110} className="mt-2 flex-1" />
                  <div className="mt-4">
                    <AvatarGroup userIds={project.memberIds} size="sm" max={4} />
                  </div>
                  <p className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
                    {FIXED_STAGES.map((stage, index) => (
                      <span key={stage.id} className={`rounded-full px-2 py-1 ${stageTone(index)}`}>
                        {mine.filter((task) => normalizeStageId(task.stageId) === stage.id).length}{" "}
                        {stage.name.toLowerCase()}
                      </span>
                    ))}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
