"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchJiraSession,
  jiraAddComment,
  jiraCreateTask,
  jiraGetTask,
  jiraListProjects,
  jiraListTasks,
  jiraListUsers,
  jiraLogin,
  jiraLogout,
  jiraUpdateTask,
  type MappedJiraUser,
} from "@/lib/jira-api";

export const jiraKeys = {
  all: ["jira"] as const,
  session: ["jira", "session"] as const,
  users: ["jira", "users"] as const,
  projects: (search = "") => ["jira", "projects", search] as const,
  tasks: ["jira", "tasks"] as const,
  task: (id: string) => ["jira", "tasks", id] as const,
};

export function useJiraSessionQuery() {
  return useQuery({
    queryKey: jiraKeys.session,
    queryFn: fetchJiraSession,
    retry: false,
    staleTime: 60_000,
  });
}

export function useJiraUsersQuery(enabled: boolean) {
  return useQuery({
    queryKey: jiraKeys.users,
    queryFn: jiraListUsers,
    enabled,
    retry: 1,
  });
}

export function useJiraProjectsQuery(enabled: boolean, search = "") {
  return useQuery({
    queryKey: jiraKeys.projects(search),
    queryFn: () => jiraListProjects(search),
    enabled,
    retry: 1,
  });
}

export function useJiraTasksQuery(enabled: boolean) {
  return useQuery({
    queryKey: jiraKeys.tasks,
    queryFn: () => jiraListTasks(),
    enabled,
    retry: 1,
  });
}

export function useJiraTaskQuery(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: jiraKeys.task(id ?? "unknown"),
    queryFn: () => jiraGetTask(id!),
    enabled: Boolean(id) && enabled,
    retry: 1,
  });
}

export function useJiraLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      jiraLogin(email, password),
    onSuccess: (result) => {
      queryClient.setQueryData(jiraKeys.session, result.user);
      void queryClient.invalidateQueries({ queryKey: jiraKeys.users });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.projects("") });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.tasks });
    },
  });
}

export function useJiraLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: jiraLogout,
    onSuccess: () => {
      queryClient.setQueryData(jiraKeys.session, null);
      queryClient.removeQueries({ queryKey: jiraKeys.users });
      queryClient.removeQueries({ queryKey: ["jira", "projects"] });
      queryClient.removeQueries({ queryKey: jiraKeys.tasks });
    },
  });
}

export function useJiraCreateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: jiraCreateTask,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jiraKeys.tasks });
    },
  });
}

export function useJiraUpdateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      jiraUpdateTask(id, payload),
    onSuccess: (patch) => {
      queryClient.setQueryData(jiraKeys.tasks, (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((task) => (task.id === patch.id ? { ...task, ...patch } : task));
      });
      queryClient.setQueryData(jiraKeys.task(patch.id), (old) =>
        old && typeof old === "object" ? { ...old, ...patch } : patch,
      );
    },
  });
}

export function useJiraAddCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
      attachments,
    }: {
      id: string;
      body: string;
      attachments?: unknown[];
    }) => jiraAddComment(id, body, attachments),
    onSuccess: (result) => {
      queryClient.setQueryData(jiraKeys.tasks, (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((task) =>
          task.id === result.taskId
            ? {
                ...task,
                comments: [...(task.comments ?? []), result.comment],
                updatedAt: result.updatedAt ?? task.updatedAt,
              }
            : task,
        );
      });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.task(result.taskId) });
    },
  });
}

export type { MappedJiraUser };
