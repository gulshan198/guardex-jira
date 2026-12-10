"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInSchema, type SignInValues } from "@/lib/schemas";
import { homePathForRole, useTasks } from "@/lib/task-store";

export default function LoginPage() {
  const { user, authReady, signIn } = useTasks();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (authReady && user) router.replace(homePathForRole(user.role));
  }, [authReady, router, user]);

  if (!authReady) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Checking session…
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-br from-background via-primary/5 to-primary/10 lg:flex-row">
      <section className="relative hidden min-h-dvh w-[42%] shrink-0 overflow-hidden xl:flex">
        <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #ea384c 0%, #1a1a1a 72%)" }} />
        <div className="relative flex w-full flex-col justify-between px-10 py-12 text-white 2xl:px-14">
          <img src="/white-full-text-logo.png" alt="Guardex" className="h-10 w-auto self-start" />
          <div>
            <h1 className="max-w-md text-4xl font-semibold tracking-[-0.03em] text-balance">Internal task management</h1>
            <p className="mt-4 max-w-sm text-base leading-6 text-white/90">
              Admins track staff progress. Team members work their assigned tasks.
            </p>
          </div>
          <p className="text-sm text-white/80">Customers do not sign in here.</p>
        </div>
      </section>

      <section className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.18)] sm:p-8">
          <div className="text-center">
            <BrandLogo className="mx-auto" />
            <h2 className="mt-3 text-xl font-medium">Welcome to Guardex</h2>
            <p className="mt-1 text-sm text-muted-foreground">Sign in with your staff account.</p>
          </div>

          <form
            className="mt-6 grid gap-3"
            onSubmit={form.handleSubmit(async (values) => {
              setSubmitting(true);
              const message = await signIn(values.email, values.password);
              setSubmitting(false);
              if (message) {
                form.setError("root", { message });
                return;
              }
            })}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="username" {...form.register("email")} />
              {form.formState.errors.email ? (
                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              ) : null}
            </div>
            {form.formState.errors.root ? (
              <p className="text-sm text-destructive">{form.formState.errors.root.message}</p>
            ) : null}
            <Button type="submit" className="mt-2 w-full" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
