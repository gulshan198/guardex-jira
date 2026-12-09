"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const src = mounted && resolvedTheme === "dark" ? "/white-full-text-logo.png" : "/full-text-logo.png";

  return <img src={src} alt="Guardex" className={cn("h-8 w-auto max-w-[9.5rem] object-contain sm:h-9 sm:max-w-none", className)} />;
}
