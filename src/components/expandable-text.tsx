"use client";

import { useState } from "react";
import { RichTextView } from "@/components/rich-text";
import { stripHtml, truncateText } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function ClampedText({
  text,
  max = 120,
  className,
}: {
  text: string;
  max?: number;
  className?: string;
}) {
  const plain = text.trim();
  if (!plain) return <p className={cn("text-sm text-muted-foreground", className)}>No description.</p>;
  return <p className={cn("text-sm leading-6 text-muted-foreground", className)}>{truncateText(plain, max)}</p>;
}

export function ExpandableHtml({
  html,
  previewChars = 160,
  empty = "No description yet.",
  className,
}: {
  html: string;
  previewChars?: number;
  empty?: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const plain = stripHtml(html || "");
  if (!plain) return <p className={cn("text-sm text-muted-foreground", className)}>{empty}</p>;

  const needsToggle = plain.length > previewChars;

  if (!needsToggle || expanded) {
    return (
      <div className={className}>
        <RichTextView html={html} />
        {needsToggle ? (
          <button
            type="button"
            className="mt-2 text-sm font-medium text-primary"
            onClick={() => setExpanded(false)}
          >
            Show less
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={className}>
      <p className="text-sm leading-6 text-muted-foreground">{truncateText(plain, previewChars)}</p>
      <button type="button" className="mt-2 text-sm font-medium text-primary" onClick={() => setExpanded(true)}>
        Show more
      </button>
    </div>
  );
}
