import { Suspense } from "react";
import { TaskPage } from "@/components/task-page";

export default function TaskRoute() {
  return (
    <Suspense fallback={<p className="px-6 py-10 text-sm text-muted-foreground">Loading task…</p>}>
      <TaskPage />
    </Suspense>
  );
}
