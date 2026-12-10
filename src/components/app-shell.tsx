"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { homePathForRole, useTasks } from "@/lib/task-store";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const SIDEBAR_KEY = "guardex-jira-sidebar-collapsed";
let sidebarCollapsedMemory: boolean | null = null;

function readSidebarCollapsed() {
  if (sidebarCollapsedMemory !== null) return sidebarCollapsedMemory;
  if (typeof window === "undefined") return false;
  sidebarCollapsedMemory = window.localStorage.getItem(SIDEBAR_KEY) === "1";
  return sidebarCollapsedMemory;
}

const adminNavItems: {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
}[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (pathname) => pathname === "/dashboard",
  },
  {
    href: "/tasks",
    label: "Tasks",
    icon: ListTodo,
    match: (pathname) => pathname === "/tasks" || pathname.startsWith("/tasks/"),
  },
  {
    href: "/users",
    label: "Users",
    icon: Users,
    match: (pathname) => pathname === "/users" || pathname.startsWith("/users/"),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    match: (pathname) => pathname === "/settings",
  },
];

const userNavItems: {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
}[] = [
  {
    href: "/tasks",
    label: "Tasks",
    match: (pathname) => pathname === "/tasks" || pathname.startsWith("/tasks/"),
  },
  {
    href: "/settings",
    label: "Settings",
    match: (pathname) => pathname === "/settings",
  },
];

function AccountMenu({
  user,
  onSignOut,
}: {
  user: { name: string; email: string; role: string };
  onSignOut: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Account menu"
          className="rounded-full"
        >
          <span className="flex size-full items-center justify-center text-xs font-semibold text-primary">
            {initials(user.name)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-0">
        <div className="border-b border-border px-3 py-3">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-2 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium capitalize text-primary">
            {user.role === "user" ? "normal user" : user.role}
          </p>
        </div>
        <div className="p-1">
          <DropdownMenuItem asChild>
            <Link href="/settings" className="cursor-pointer">
              <Settings className="mr-2 size-4" />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onSelect={onSignOut}
          >
            <LogOut className="mr-2 size-4" />
            Sign out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({
  title,
  action,
  children,
  hidePageHeading = false,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  hidePageHeading?: boolean;
}) {
  const { user, authReady, signOut } = useTasks();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(() => sidebarCollapsedMemory ?? false);
  const [sidebarReady, setSidebarReady] = useState(() => sidebarCollapsedMemory !== null);
  const isAdmin = user?.role === "admin";
  const homeHref = user ? homePathForRole(user.role) : "/";

  const adminItems = useMemo(() => adminNavItems, []);

  useLayoutEffect(() => {
    setCollapsed(readSidebarCollapsed());
    setSidebarReady(true);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role === "user" && pathname === "/dashboard") {
      router.replace("/tasks");
    }
    if (pathname === "/projects" || pathname.startsWith("/projects/")) {
      router.replace("/tasks");
    }
  }, [authReady, pathname, router, user]);

  useEffect(() => {
    if (!sidebarReady || !isAdmin) return;
    sidebarCollapsedMemory = collapsed;
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  }, [collapsed, isAdmin, sidebarReady]);

  if (!authReady) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Checking session…
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Redirecting to sign in…
      </main>
    );
  }

  const handleSignOut = () => {
    void (async () => {
      await signOut();
      router.replace("/");
    })();
  };

  const pageChrome = (
    <>
      {hidePageHeading ? (
        action ? <div className="mb-5">{action}</div> : null
      ) : (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">{title}</h1>
          </div>
          {action}
        </div>
      )}
      {children}
    </>
  );

  if (!isAdmin) {
    return (
      <div className="min-h-dvh text-foreground">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:h-14 lg:py-0 xl:px-8">
            <div className="flex min-w-0 items-center gap-4">
              <Link href={homeHref} className="min-w-0 shrink-0">
                <BrandLogo />
              </Link>
              <nav aria-label="Workspace" className="flex items-center gap-1">
                {userNavItems.map((item) => {
                  const active = item.match(pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="flex min-w-0 items-center gap-3">
              <p className="hidden truncate text-sm font-semibold sm:block">{title}</p>
              <AccountMenu user={user} onSignOut={handleSignOut} />
            </div>
          </div>
        </header>
        <main
          className={cn(
            "mx-auto w-full max-w-[90rem] flex-1 px-4 pb-8 sm:px-6 xl:px-8",
            hidePageHeading ? "pt-5" : "pt-6",
          )}
        >
          {pageChrome}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh text-foreground md:flex">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card md:flex",
          collapsed ? "w-[4.5rem]" : "w-60",
        )}
      >
        <div className={cn("flex h-14 items-center border-b border-border px-3", collapsed ? "justify-center" : "px-4")}>
          <Link href={homeHref} className={cn("min-w-0", collapsed && "hidden")}>
            <BrandLogo />
          </Link>
          {collapsed ? (
            <Link
              href={homeHref}
              className="flex size-9 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
            >
              G
            </Link>
          ) : null}
        </div>
        <nav aria-label="Workspace" className="flex flex-1 flex-col gap-1 p-2">
          {adminItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  collapsed && "justify-center px-0",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {!collapsed ? <span>{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-2">
          <Button
            type="button"
            variant="ghost"
            className={cn("w-full", collapsed ? "px-0" : "justify-start")}
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
            {!collapsed ? <span>Collapse</span> : null}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:h-14 lg:py-0">
            <Link href={homeHref} className="min-w-0 md:hidden">
              <BrandLogo />
            </Link>
            <div className="hidden min-w-0 md:block">
              <p className="truncate text-sm font-semibold">{title}</p>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <AccountMenu user={user} onSignOut={handleSignOut} />
            </div>
          </div>
        </header>

        <main
          className={cn(
            "mx-auto w-full max-w-[90rem] flex-1 px-4 pb-24 sm:px-6 md:pb-8 xl:px-8",
            hidePageHeading ? "pt-5" : "pt-6",
          )}
        >
          {pageChrome}
        </main>

        <nav
          aria-label="Mobile"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <ul className="grid grid-cols-3">
            {adminItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-medium",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
