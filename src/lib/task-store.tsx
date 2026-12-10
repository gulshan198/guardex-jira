"use client";

import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { type GuardexProject } from "@/lib/guardex-projects";
import {
  JiraApiError,
  jiraAddComment,
  jiraCreateTask,
  jiraLogin,
  jiraLogout,
  jiraUpdateTask,
  setStoredAccessToken,
} from "@/lib/jira-api";
import {
  jiraKeys,
  useJiraProjectsQuery,
  useJiraSessionQuery,
  useJiraTasksQuery,
  useJiraUsersQuery,
} from "@/lib/jira-queries";

export type Role = "admin" | "user";
export type Priority = "low" | "medium" | "high" | "urgent";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status?: string;
  avatarUrl?: string;
};

export type Stage = {
  id: string;
  name: string;
};

/** Guardex prod project mirrored for task assignment (ops_panel shape). */
export type Project = {
  id: string;
  name: string;
  description: string;
  status: string;
  leadId: string;
  memberIds: string[];
  stages: Stage[];
  createdAt: string;
  updatedAt: string;
};

export type Attachment = {
  id: string;
  name: string;
  url: string;
  mime: string;
  path?: string;
  size?: number;
};

/** @deprecated Prefer Attachment */
export type TaskImage = Attachment;

export type Comment = {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  parentId: string | null;
  attachments: Attachment[];
};

export type Subtask = {
  id: string;
  title: string;
  done: boolean;
};

export type TaskHistoryChange = {
  field: string;
  from: unknown;
  to: unknown;
};

export type TaskHistory = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: "created" | "updated" | "moved" | "commented" | "subtask";
  changes: TaskHistoryChange[];
  note?: string;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  stageId: string;
  priority: Priority;
  tags: string[];
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  subtasks: Subtask[];
  attachments: Attachment[];
  comments: Comment[];
  history: TaskHistory[];
  createdById?: string;
};

export const TAG_OPTIONS = [
  "nextjs",
  "nodejs",
  "ai",
  "ops",
  "camera",
  "alerts",
  "frontend",
  "backend",
] as const;

export const PRIORITY_OPTIONS: Priority[] = ["low", "medium", "high", "urgent"];

export const FIXED_STAGES: Stage[] = [
  { id: "todo", name: "To do" },
  { id: "inprogress", name: "In progress" },
  { id: "review", name: "Review" },
  { id: "done", name: "Done" },
];

function cloneStages(): Stage[] {
  return FIXED_STAGES.map((stage) => ({ ...stage }));
}

export function normalizeStageId(stageId: string) {
  if (stageId === "progress") return "inprogress";
  return FIXED_STAGES.some((stage) => stage.id === stageId) ? stageId : "todo";
}

function toStoreProject(project: GuardexProject, staff: User[]): Project {
  const admin = staff.find((person) => person.role === "admin");
  return {
    id: project.id,
    name: project.name,
    description: project.description ? `<p>${project.description}</p>` : "",
    status: project.status || "active",
    leadId: admin?.id ?? staff[0]?.id ?? "",
    memberIds: staff.length > 0 ? staff.map((person) => person.id) : [],
    stages: cloneStages(),
    createdAt: project.createdAt ?? "2026-11-20T08:00:00.000Z",
    updatedAt: project.updatedAt ?? "2026-12-08T10:00:00.000Z",
  };
}

export type ProjectInput = {
  name: string;
  description: string;
  leadId: string;
  memberIds: string[];
};

export type TaskInput = {
  title: string;
  description: string;
  projectId: string;
  assigneeId?: string;
  stageId?: string;
  priority?: Priority;
  tags?: string[];
  startDate?: string | null;
  dueDate?: string | null;
  attachments: Attachment[];
  subtasks?: Subtask[];
};

export type CommentInput = {
  body: string;
  parentId?: string | null;
  attachments?: Attachment[];
};

type TaskStoreState = {
  user: User | null;
  staff: User[];
  authReady: boolean;
  projects: Project[];
  projectsSource: "api" | "sample";
  tasks: Task[];
  hydrate: (slice: Partial<TaskStoreState>) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  createProject: (input: ProjectInput) => string | null;
  updateProject: (id: string, input: ProjectInput) => string | null;
  createTask: (input: TaskInput) => Promise<string | null>;
  updateTask: (id: string, input: Record<string, unknown>) => Promise<string | null>;
  moveTask: (id: string, stageId: string) => Promise<string | null>;
  addComment: (taskId: string, input: CommentInput) => Promise<string | null>;
  addSubtask: (taskId: string, title: string) => Promise<string | null>;
  toggleSubtask: (taskId: string, subtaskId: string) => Promise<string | null>;
  removeSubtask: (taskId: string, subtaskId: string) => Promise<string | null>;
};

let queryClientRef: ReturnType<typeof useQueryClient> | null = null;

export function bindTaskQueryClient(client: ReturnType<typeof useQueryClient>) {
  queryClientRef = client;
}

function getQueryClient() {
  if (!queryClientRef) {
    throw new Error("Query client is not bound. Wrap the app in TaskProvider.");
  }
  return queryClientRef;
}

/** Keep list cache, detail cache, and Zustand in sync after a slim PATCH. */
function applyTaskPatch(id: string, patch: Record<string, unknown>, set: (partial: Partial<TaskStoreState>) => void, get: () => TaskStoreState) {
  const queryClient = getQueryClient();
  queryClient.setQueryData(jiraKeys.tasks, (old) => {
    if (!Array.isArray(old)) return old;
    return old.map((task) => ((task as Task).id === id ? { ...(task as Task), ...patch } : task));
  });
  queryClient.setQueryData(jiraKeys.task(id), (old) => {
    if (old && typeof old === "object") return { ...(old as Task), ...patch };
    return old;
  });
  set({
    tasks: get().tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
  });
}

function resolveTask(taskId: string, get: () => TaskStoreState): Task | undefined {
  const fromStore = get().tasks.find((item) => item.id === taskId);
  try {
    const fromDetail = getQueryClient().getQueryData(jiraKeys.task(taskId)) as Task | undefined;
    if (fromStore && fromDetail) return { ...fromDetail, ...fromStore };
    return fromStore ?? fromDetail;
  } catch {
    return fromStore;
  }
}

export const useTaskStore = create<TaskStoreState>((set, get) => ({
  user: null,
  staff: [],
  authReady: false,
  projects: [],
  projectsSource: "sample",
  tasks: [],
  hydrate(slice) {
    set(slice);
  },
  async signIn(email, password) {
    if (!email.trim()) return "Enter an email.";
    if (!password.trim()) return "Enter a password.";
    const queryClient = getQueryClient();
    try {
      const result = await jiraLogin(email.trim().toLowerCase(), password);
      queryClient.setQueryData(jiraKeys.session, result.user);
      void queryClient.invalidateQueries({ queryKey: jiraKeys.users });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.projects("") });
      void queryClient.invalidateQueries({ queryKey: jiraKeys.tasks });
      return null;
    } catch (error) {
      if (error instanceof JiraApiError) return error.message;
      return "Sign in failed.";
    }
  },
  async signOut() {
    // Clear local auth first so protected pages redirect instead of rendering blank.
    setStoredAccessToken(null);
    try {
      const queryClient = getQueryClient();
      queryClient.setQueryData(jiraKeys.session, null);
      queryClient.removeQueries({ queryKey: jiraKeys.users });
      queryClient.removeQueries({ queryKey: ["jira", "projects"] });
      queryClient.removeQueries({ queryKey: jiraKeys.tasks });
    } catch {
      // Query client may be unbound during teardown.
    }
    set({
      user: null,
      staff: [],
      projects: [],
      tasks: [],
      projectsSource: "sample",
      authReady: true,
    });
    try {
      await jiraLogout();
    } catch {
      // Cookie/server logout is best-effort once local session is gone.
    }
  },
  async refreshProjects() {
    await getQueryClient().invalidateQueries({ queryKey: ["jira", "projects"] });
  },
  createProject() {
    return "Projects are listed from Guardex. Create them in ops/prod, not here.";
  },
  updateProject() {
    return "Projects come from Guardex and cannot be edited here.";
  },
  async createTask(input) {
    const { user } = get();
    if (!user) return "Sign in first.";
    if (user.role !== "admin") return "Only an admin can create tasks.";
    try {
      await jiraCreateTask({
        title: input.title,
        description: input.description,
        projectId: input.projectId,
        assigneeId: input.assigneeId,
        stageId: input.stageId ?? "todo",
        priority: input.priority,
        tags: input.tags,
        startDate: input.startDate || null,
        dueDate: input.dueDate || null,
        attachments: input.attachments,
        subtasks: input.subtasks ?? [],
      });
      await getQueryClient().invalidateQueries({ queryKey: jiraKeys.tasks });
      return null;
    } catch (error) {
      if (error instanceof JiraApiError) return error.message;
      return "Could not create task.";
    }
  },
  async updateTask(id, input) {
    const { user } = get();
    if (!user) return "Sign in first.";
    if (user.role !== "admin") return "Only an admin can edit task details.";
    try {
      const payload = { ...input };
      if ("startDate" in payload) payload.startDate = (payload.startDate as string | null) || null;
      if ("dueDate" in payload) payload.dueDate = (payload.dueDate as string | null) || null;
      const patch = await jiraUpdateTask(id, payload);
      applyTaskPatch(id, patch as Record<string, unknown>, set, get);
      return null;
    } catch (error) {
      if (error instanceof JiraApiError) return error.message;
      return "Could not update task.";
    }
  },
  async moveTask(id, stageId) {
    const nextStage = normalizeStageId(stageId);
    const previousTasks = get().tasks;
    const current = previousTasks.find((task) => task.id === id);
    if (!current || normalizeStageId(current.stageId) === nextStage) return null;

    const queryClient = getQueryClient();
    const previousQueryTasks = queryClient.getQueryData(jiraKeys.tasks);
    const previousDetail = queryClient.getQueryData(jiraKeys.task(id));

    const applyStage = <T extends { id: string; stageId: string; completedAt?: string | null }>(
      task: T,
    ): T => {
      if (task.id !== id) return task;
      return {
        ...task,
        stageId: nextStage,
        completedAt:
          nextStage === "done" ? task.completedAt ?? new Date().toISOString() : null,
      };
    };

    // Optimistic UI + cache so the card does not snap back while the API runs.
    set({ tasks: previousTasks.map(applyStage) });
    queryClient.setQueryData(jiraKeys.tasks, (old) =>
      Array.isArray(old) ? old.map((task) => applyStage(task as Task)) : old,
    );
    queryClient.setQueryData(jiraKeys.task(id), (old) =>
      old && typeof old === "object" ? applyStage(old as Task) : old,
    );

    try {
      const patch = await jiraUpdateTask(id, { stageId: nextStage });
      applyTaskPatch(id, patch as Record<string, unknown>, set, get);
      return null;
    } catch (error) {
      set({ tasks: previousTasks });
      queryClient.setQueryData(jiraKeys.tasks, previousQueryTasks);
      queryClient.setQueryData(jiraKeys.task(id), previousDetail);
      if (error instanceof JiraApiError) return error.message;
      return "Could not move task.";
    }
  },
  async addComment(taskId, input) {
    const { user } = get();
    if (!user) return "Sign in first.";
    if (input.parentId) return "Nested replies are turned off for now.";
    try {
      const result = await jiraAddComment(taskId, input.body, input.attachments ?? []);
      const commentPatch = {
        comments: [...(resolveTask(result.taskId, get)?.comments ?? []), result.comment],
        updatedAt: result.updatedAt,
      };
      applyTaskPatch(result.taskId, commentPatch, set, get);
      return null;
    } catch (error) {
      if (error instanceof JiraApiError) return error.message;
      return "Could not add comment.";
    }
  },
  async addSubtask(taskId, title) {
    const { user } = get();
    if (!user) return "Sign in first.";
    if (user.role !== "admin") return "Only an admin can add subtasks.";
    const text = title.trim();
    if (!text) return "Give the subtask a title.";
    const task = resolveTask(taskId, get);
    if (!task) return "That task is not in your workspace.";
    const nextSubtasks = [
      ...(task.subtasks ?? []),
      { id: `sub-${Date.now()}`, title: text, done: false },
    ];
    applyTaskPatch(taskId, { subtasks: nextSubtasks }, set, get);
    try {
      const patch = await jiraUpdateTask(taskId, { subtasks: nextSubtasks });
      applyTaskPatch(taskId, patch as Record<string, unknown>, set, get);
      return null;
    } catch (error) {
      applyTaskPatch(taskId, { subtasks: task.subtasks }, set, get);
      if (error instanceof JiraApiError) return error.message;
      return "Could not add subtask.";
    }
  },
  async toggleSubtask(taskId, subtaskId) {
    const { user } = get();
    if (!user) return "Sign in first.";
    const task = resolveTask(taskId, get);
    if (!task) return "That task is not in your workspace.";
    if (!canToggleSubtask(user, task)) return "You can only update subtasks on your assigned tasks.";

    const nextSubtasks = (task.subtasks ?? []).map((sub) =>
      sub.id === subtaskId ? { ...sub, done: !sub.done } : sub,
    );
    const payload: Record<string, unknown> = { subtasks: nextSubtasks };
    if (nextSubtasks.length > 0 && nextSubtasks.every((item) => item.done)) {
      payload.stageId = "done";
    }

    // Optimistic so the checkbox updates before the PATCH returns.
    applyTaskPatch(taskId, payload, set, get);
    try {
      const patch = await jiraUpdateTask(taskId, payload);
      applyTaskPatch(taskId, patch as Record<string, unknown>, set, get);
      return null;
    } catch (error) {
      applyTaskPatch(
        taskId,
        { subtasks: task.subtasks, stageId: task.stageId, completedAt: task.completedAt },
        set,
        get,
      );
      if (error instanceof JiraApiError) return error.message;
      return "Could not update subtask.";
    }
  },
  async removeSubtask(taskId, subtaskId) {
    const { user } = get();
    if (!user) return "Sign in first.";
    if (user.role !== "admin") return "Only an admin can remove subtasks.";
    const task = resolveTask(taskId, get);
    if (!task) return "That task is not in your workspace.";
    const nextSubtasks = (task.subtasks ?? []).filter((sub) => sub.id !== subtaskId);
    applyTaskPatch(taskId, { subtasks: nextSubtasks }, set, get);
    try {
      const patch = await jiraUpdateTask(taskId, { subtasks: nextSubtasks });
      applyTaskPatch(taskId, patch as Record<string, unknown>, set, get);
      return null;
    } catch (error) {
      applyTaskPatch(taskId, { subtasks: task.subtasks }, set, get);
      if (error instanceof JiraApiError) return error.message;
      return "Could not remove subtask.";
    }
  },
}));

/** Live staff directory mirror for helpers that read outside React. */
export let users: User[] = [];

function syncUsersDirectory(next: User[]) {
  users = next;
}

export function canAccessProject(user: User | null, _project: Project) {
  if (!user) return false;
  return user.role === "admin" || user.role === "user";
}

export function canSeeTask(user: User | null, task: Task) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return task.assigneeId === user.id;
}

export function homePathForRole(role: Role) {
  return role === "admin" ? "/dashboard" : "/tasks";
}

export function doneStageId(project: Project) {
  return project.stages[project.stages.length - 1]?.id ?? null;
}

export function isDoneStage(project: Project, stageId: string) {
  return doneStageId(project) === stageId;
}

export function personName(id: string) {
  return useTaskStore.getState().staff.find((person) => person.id === id)?.name
    ?? users.find((person) => person.id === id)?.name
    ?? "Unassigned";
}

export function stageName(project: Project | undefined, stageId: string) {
  return project?.stages.find((stage) => stage.id === stageId)?.name ?? "Unknown stage";
}

/** Task info edits (title, description, add/remove subtasks, etc.) — admin only. */
export function canEditTask(user: User | null, _task?: Task) {
  return Boolean(user && user.role === "admin");
}

/** Assignees may check/uncheck subtasks; only admins change the checklist itself. */
export function canToggleSubtask(user: User | null, task: Task) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return task.assigneeId === user.id;
}

export function subtaskProgress(task: Task) {
  if (task.subtasks.length === 0) return null;
  const done = task.subtasks.filter((item) => item.done).length;
  return { done, total: task.subtasks.length };
}

/** Keeps Zustand hydrated from React Query. */
function TaskStoreSync() {
  const queryClient = useQueryClient();
  const sessionQuery = useJiraSessionQuery();
  const user = sessionQuery.data ?? null;
  // isPending only — background refetches must not flip the app into an unready blank state.
  const sessionSettled = !sessionQuery.isPending;
  const usersQuery = useJiraUsersQuery(Boolean(user));
  const projectsQuery = useJiraProjectsQuery(Boolean(user));
  const tasksQuery = useJiraTasksQuery(Boolean(user));
  const hydrate = useTaskStore((state) => state.hydrate);

  useEffect(() => {
    bindTaskQueryClient(queryClient);
  }, [queryClient]);

  useEffect(() => {
    const staff =
      usersQuery.data && usersQuery.data.length > 0 ? usersQuery.data : user ? [user] : [];
    syncUsersDirectory(staff);
    const projects = (projectsQuery.data ?? []).map((project) => toStoreProject(project, staff));
    const tasks = (tasksQuery.data ?? []).map((task) => ({
      ...task,
      history: task.history ?? [],
      comments: task.comments ?? [],
      subtasks: task.subtasks ?? [],
      attachments: task.attachments ?? [],
      tags: task.tags ?? [],
    }));
    const workspaceReady =
      !user || (!usersQuery.isPending && !projectsQuery.isPending && !tasksQuery.isPending);
    hydrate({
      user,
      staff,
      authReady: sessionSettled && workspaceReady,
      projects,
      projectsSource: projectsQuery.isSuccess ? "api" : "sample",
      tasks,
    });
  }, [
    hydrate,
    projectsQuery.data,
    projectsQuery.isPending,
    projectsQuery.isSuccess,
    sessionSettled,
    tasksQuery.data,
    tasksQuery.isPending,
    user,
    usersQuery.data,
    usersQuery.isPending,
  ]);

  return null;
}

export function TaskProvider({ children }: { children: ReactNode }) {
  return (
    <>
      <TaskStoreSync />
      {children}
    </>
  );
}

/** Prefer `useTaskStore` selectors; kept for existing call sites. */
export function useTasks() {
  return useTaskStore();
}
