"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInSchema, type SignInValues } from "@/lib/schemas";
import { useTasks, users } from "@/lib/task-store";

export default function LoginPage() {
  const { user, signIn } = useTasks();
  const router = useRouter();
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: users[0].email,
      password: "sample",
    },
  });

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [router, user]);

  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-br from-background via-primary/5 to-primary/10 lg:flex-row">
      <section className="relative hidden min-h-dvh w-[42%] shrink-0 overflow-hidden xl:flex">
        <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #ea384c 0%, #1a1a1a 72%)" }} />
        <div className="relative flex w-full flex-col justify-between px-10 py-12 text-white 2xl:px-14">
          <img src="/white-full-text-logo.png" alt="Guardex" className="h-10 w-auto self-start" />
          <div>
            <h1 className="max-w-md text-4xl font-semibold tracking-[-0.03em] text-balance">Internal task management</h1>
            <p className="mt-4 max-w-sm text-base leading-6 text-white/90">
              Projects, a board of every task, and a board for each project. For Guardex staff.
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
            <p className="mt-1 text-sm text-muted-foreground">
              Sample password is <span className="font-semibold text-foreground">sample</span>.
            </p>
          </div>

          <form
            className="mt-6 grid gap-3"
            onSubmit={form.handleSubmit((values) => {
              const message = signIn(values.email, values.password);
              if (message) {
                form.setError("root", { message });
                return;
              }
              router.push("/dashboard");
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
              <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              ) : null}
            </div>
            {form.formState.errors.root ? (
              <p className="text-sm text-destructive">{form.formState.errors.root.message}</p>
            ) : null}
            <Button type="submit" className="mt-2 w-full">
              Sign in
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-4">
            <p className="text-center text-sm font-medium text-muted-foreground">Sample accounts</p>
            <ul className="mt-3 space-y-2">
              {users.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => {
                      form.setValue("email", person.email);
                      form.setValue("password", "sample");
                      form.clearErrors();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2 text-left text-sm hover:border-primary/40 hover:bg-primary/5"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium">{person.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">{person.email}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary capitalize">
                      {person.role}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
