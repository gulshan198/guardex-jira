import { Suspense } from "react";
import { ProjectBoard } from "@/components/project-board";

export default function ProjectBoardPage() {
  return (
    <Suspense fallback={<p className="px-6 py-10 text-sm text-muted-foreground">Loading project…</p>}>
      <ProjectBoard />
    </Suspense>
  );
}
