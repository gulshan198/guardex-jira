"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Projects UI is hidden — keep route so old links redirect cleanly. */
export default function ProjectBoardPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/tasks");
  }, [router]);
  return (
    <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
      Redirecting…
    </main>
  );
}
