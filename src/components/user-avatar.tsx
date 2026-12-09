"use client";

import type { CSSProperties } from "react";
import { users, type User } from "@/lib/task-store";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const avatarPalette = [
  { bg: "#ec4899", fg: "#ffffff" },
  { bg: "#f97316", fg: "#ffffff" },
  { bg: "#22c55e", fg: "#ffffff" },
  { bg: "#38bdf8", fg: "#ffffff" },
  { bg: "#a855f7", fg: "#ffffff" },
  { bg: "#e11d48", fg: "#ffffff" },
  { bg: "#14b8a6", fg: "#ffffff" },
  { bg: "#eab308", fg: "#111827" },
];

function avatarColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return avatarPalette[hash % avatarPalette.length];
}

const sizeClass = {
  sm: "size-7 text-[10px]",
  md: "size-8 text-[11px]",
  lg: "size-9 text-xs",
} as const;

export function UserAvatar({
  userId,
  user,
  size = "md",
  className,
  style,
}: {
  userId?: string;
  user?: User | null;
  size?: keyof typeof sizeClass;
  className?: string;
  style?: CSSProperties;
}) {
  const person = user ?? users.find((item) => item.id === userId);
  if (!person) {
    return (
      <span
        style={style}
        className={cn(
          "avatar-chip inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground ring-2 ring-background",
          sizeClass[size],
          className,
        )}
      >
        ?
      </span>
    );
  }

  const color = avatarColor(person.id || person.name);

  return (
    <span
      style={{
        ...style,
        ...(person.avatarUrl ? undefined : { backgroundColor: color.bg, color: color.fg }),
      }}
      className={cn(
        "avatar-chip relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-background",
        sizeClass[size],
        className,
      )}
    >
      <span className="absolute inset-0 overflow-hidden rounded-full">
        {person.avatarUrl ? (
          <img src={person.avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center tracking-wide" aria-hidden="true">
            {initials(person.name)}
          </span>
        )}
      </span>
      <span className="sr-only">{person.name}</span>
      <span className="avatar-tooltip pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-50">
        <span className="relative block whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-900 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)]">
          {person.name}
          <span className="avatar-tooltip-arrow" aria-hidden="true" />
        </span>
      </span>
    </span>
  );
}

export function AvatarGroup({
  userIds,
  size = "md",
  max = 5,
  className,
}: {
  userIds: string[];
  size?: keyof typeof sizeClass;
  max?: number;
  className?: string;
}) {
  const unique = [...new Set(userIds)];
  const shown = unique.slice(0, max);
  const rest = unique.length - shown.length;

  return (
    <div className={cn("avatar-group inline-flex items-center", className)}>
      <div className="avatar-stack flex items-center">
        {shown.map((id, index) => (
          <UserAvatar
            key={id}
            userId={id}
            size={size}
            className="avatar-stack-item"
            style={{ zIndex: shown.length - index, animationDelay: `${index * 45}ms` }}
          />
        ))}
        {rest > 0 ? (
          <span
            style={{ zIndex: 0, animationDelay: `${shown.length * 45}ms` }}
            className={cn(
              "avatar-chip avatar-stack-item inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-700 font-semibold text-white ring-2 ring-background",
              sizeClass[size],
            )}
            title={`${rest} more`}
          >
            +{rest}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function UserAvatarLabel({
  userId,
  size = "md",
  className,
}: {
  userId: string;
  size?: keyof typeof sizeClass;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <UserAvatar userId={userId} size={size} />
    </span>
  );
}
