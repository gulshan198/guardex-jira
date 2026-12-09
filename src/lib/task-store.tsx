"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Role = "manager" | "member";
export type Priority = "low" | "medium" | "high" | "urgent";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
};

export type Stage = {
  id: string;
  name: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  leadId: string;
  memberIds: string[];
  stages: Stage[];
  createdById: string;
  createdAt: string;
  updatedAt: string;
};

export type Attachment = {
  id: string;
  name: string;
  url: string;
  mime: string;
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

export const users: User[] = [
  { id: "asha", name: "Asha Mehta", email: "asha@guardex.sample", role: "manager" },
  { id: "rohan", name: "Rohan Iyer", email: "rohan@guardex.sample", role: "member" },
  { id: "meera", name: "Meera Shah", email: "meera@guardex.sample", role: "member" },
];

function cloneStages(stages: Stage[]): Stage[] {
  return stages.map((stage) => ({ ...stage }));
}

const defaultStages: Stage[] = [
  { id: "todo", name: "To do" },
  { id: "progress", name: "In progress" },
  { id: "done", name: "Done" },
];

const seedProjects: Project[] = [
  {
    id: "site-onboarding",
    name: "Site onboarding",
    description:
      "<p>Stand up a new Guardex site from empty project to live. Capture the site address, gate hours, camera zones, and owner sign-in before handoff. Keep the onboarding checklist current as each zone goes live.</p>",
    leadId: "asha",
    memberIds: ["asha", "rohan", "meera"],
    stages: cloneStages(defaultStages),
    createdById: "asha",
    createdAt: "2026-11-12T06:30:00.000Z",
    updatedAt: "2026-12-08T04:15:00.000Z",
  },
  {
    id: "alert-delivery",
    name: "Alert delivery",
    description:
      "<p>Who receives alerts, and whether mail and WhatsApp go out. Track recipient lists, bounce retries, and night intrusion mail so ops can confirm delivery without digging through the queue.</p>",
    leadId: "asha",
    memberIds: ["asha", "meera"],
    stages: [
      { id: "todo", name: "To do" },
      { id: "progress", name: "In progress" },
      { id: "review", name: "Review" },
      { id: "done", name: "Done" },
    ],
    createdById: "asha",
    createdAt: "2026-11-18T09:00:00.000Z",
    updatedAt: "2026-12-07T11:20:00.000Z",
  },
  {
    id: "shift-reports",
    name: "Shift reports",
    description:
      "<p>Daily shift summaries, exports, and headcount checks. Match live headcount to the roster and leave the sample export with the shift lead before the next handoff.</p>",
    leadId: "asha",
    memberIds: ["asha", "rohan"],
    stages: cloneStages(defaultStages),
    createdById: "asha",
    createdAt: "2026-11-22T08:10:00.000Z",
    updatedAt: "2026-12-06T16:45:00.000Z",
  },
];

const seedTasks: Task[] = [
  {
    id: "t1",
    title: "Collect the site address and shift times",
    description: "<p>Ask the site owner for the address, gate hours, and the three shift windows.</p>",
    projectId: "site-onboarding",
    assigneeId: "rohan",
    stageId: "todo",
    priority: "high",
    tags: ["ops", "camera"],
    startDate: "2026-12-01",
    dueDate: "2026-12-10",
    completedAt: null,
    subtasks: [
      { id: "st1", title: "Confirm gate hours", done: false },
      { id: "st2", title: "Note three shift windows", done: false },
    ],
    attachments: [],
    comments: [
      {
        id: "c1",
        authorId: "asha",
        body: "<p>Use the address from the onboarding mail, not the old ops sheet.</p>",
        createdAt: "2026-12-08T04:15:00.000Z",
        parentId: null,
        attachments: [],
      },
    ],
  },
  {
    id: "t2",
    title: "Name the zones on the floor plan",
    description: "<p>Label each camera zone the way the floor plan names the rooms.</p>",
    projectId: "site-onboarding",
    assigneeId: "meera",
    stageId: "progress",
    priority: "medium",
    tags: ["camera", "frontend"],
    startDate: "2026-12-03",
    dueDate: "2026-12-12",
    completedAt: null,
    subtasks: [
      { id: "st3", title: "Map lobby cameras", done: true },
      { id: "st4", title: "Map warehouse cameras", done: false },
    ],
    attachments: [],
    comments: [],
  },
  {
    id: "t3",
    title: "Confirm the owner can sign in",
    description: "<p>The owner should reach the dashboard with the sample project selected.</p>",
    projectId: "site-onboarding",
    assigneeId: "asha",
    stageId: "done",
    priority: "urgent",
    tags: ["nextjs", "frontend"],
    startDate: "2026-11-28",
    dueDate: "2026-12-05",
    completedAt: "2026-12-04T10:00:00.000Z",
    subtasks: [
      { id: "st5", title: "Reset sample password", done: true },
      { id: "st6", title: "Verify project selected", done: true },
    ],
    attachments: [],
    comments: [],
  },
  {
    id: "t4",
    title: "List WhatsApp recipients for alerts",
    description: "<p>Names and numbers for the people who should get intrusion alerts.</p>",
    projectId: "alert-delivery",
    assigneeId: "meera",
    stageId: "todo",
    priority: "medium",
    tags: ["alerts", "ops"],
    startDate: "2026-12-02",
    dueDate: "2026-12-14",
    completedAt: null,
    subtasks: [],
    attachments: [],
    comments: [],
  },
  {
    id: "t5",
    title: "Retry a failed alert email",
    description: "<p>The night mail bounced. Send it again and note what the inbox returned.</p>",
    projectId: "alert-delivery",
    assigneeId: "meera",
    stageId: "progress",
    priority: "high",
    tags: ["alerts", "nodejs", "backend"],
    startDate: "2026-12-06",
    dueDate: "2026-12-09",
    completedAt: null,
    subtasks: [{ id: "st7", title: "Capture bounce reason", done: true }],
    attachments: [],
    comments: [],
  },
  {
    id: "t6",
    title: "Check the night intrusion mail",
    description: "<p>Confirm the sample intrusion mail left the queue.</p>",
    projectId: "alert-delivery",
    assigneeId: "asha",
    stageId: "done",
    priority: "low",
    tags: ["alerts", "ai"],
    startDate: "2026-11-30",
    dueDate: "2026-12-03",
    completedAt: "2026-12-02T18:20:00.000Z",
    subtasks: [],
    attachments: [],
    comments: [],
  },
  {
    id: "t7",
    title: "Draft yesterday's shift summary",
    description: "<p>One paragraph per shift, plus anything the cameras missed.</p>",
    projectId: "shift-reports",
    assigneeId: "rohan",
    stageId: "todo",
    priority: "medium",
    tags: ["ops"],
    startDate: "2026-12-08",
    dueDate: "2026-12-11",
    completedAt: null,
    subtasks: [],
    attachments: [],
    comments: [],
  },
  {
    id: "t8",
    title: "Match headcount to the roster",
    description: "<p>Compare the live headcount with the roster for the morning shift.</p>",
    projectId: "shift-reports",
    assigneeId: "rohan",
    stageId: "progress",
    priority: "high",
    tags: ["ops", "ai"],
    startDate: "2026-12-07",
    dueDate: "2026-12-10",
    completedAt: null,
    subtasks: [
      { id: "st8", title: "Pull morning roster", done: true },
      { id: "st9", title: "Compare live count", done: false },
    ],
    attachments: [],
    comments: [],
  },
  {
    id: "t9",
    title: "Publish the sample shift export",
    description: "<p>Export the sample day and leave the file with the shift lead.</p>",
    projectId: "shift-reports",
    assigneeId: "asha",
    stageId: "done",
    priority: "low",
    tags: ["backend", "nodejs"],
    startDate: "2026-11-25",
    dueDate: "2026-12-01",
    completedAt: "2026-11-30T15:00:00.000Z",
    subtasks: [],
    attachments: [],
    comments: [],
  },
];

export type StageInput = {
  id?: string;
  name: string;
};

export type ProjectInput = {
  name: string;
  description: string;
  leadId: string;
  memberIds: string[];
  stages: StageInput[];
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
};

export type CommentInput = {
  body: string;
  parentId?: string | null;
  attachments?: Attachment[];
};

type Store = {
  user: User | null;
  projects: Project[];
  tasks: Task[];
  signIn: (email: string, password: string) => string | null;
  signOut: () => void;
  createProject: (input: ProjectInput) => string | null;
  updateProject: (id: string, input: ProjectInput) => string | null;
  createTask: (input: TaskInput) => string | null;
  updateTask: (id: string, input: TaskInput) => string | null;
  moveTask: (id: string, stageId: string) => void;
  addComment: (taskId: string, input: CommentInput) => string | null;
  addSubtask: (taskId: string, title: string) => string | null;
  toggleSubtask: (taskId: string, subtaskId: string) => string | null;
  removeSubtask: (taskId: string, subtaskId: string) => string | null;
};

const TaskContext = createContext<Store | null>(null);

function hasAccess(user: User, project: Project) {
  if (user.role === "manager") return true;
  return project.leadId === user.id || project.memberIds.includes(user.id);
}

export function canAccessProject(user: User | null, project: Project) {
  if (!user) return false;
  return hasAccess(user, project);
}

export function doneStageId(project: Project) {
  return project.stages[project.stages.length - 1]?.id ?? null;
}

export function isDoneStage(project: Project, stageId: string) {
  return doneStageId(project) === stageId;
}

function normalizeStages(stages: StageInput[], stamp: number): Stage[] | string {
  const cleaned = stages
    .map((stage) => ({ id: stage.id?.trim() || undefined, name: stage.name.trim() }))
    .filter((stage) => stage.name);
  if (cleaned.length === 0) return "Add at least one task stage.";
  return cleaned.map((stage, index) => ({
    id: stage.id || `stage-${stamp}-${index}`,
    name: stage.name,
  }));
}

function resolveMembers(leadId: string, memberIds: string[]): { ok: true; lead: User; memberIds: string[] } | { ok: false; error: string } {
  const lead = users.find((person) => person.id === leadId);
  if (!lead) return { ok: false, error: "Choose a project lead." };
  return {
    ok: true,
    lead,
    memberIds: [...new Set([lead.id, ...memberIds])].filter((id) => users.some((person) => person.id === id)),
  };
}

function withStageCompletion(task: Task, project: Project | undefined, stageId: string): Task {
  if (!project) return { ...task, stageId };
  const done = isDoneStage(project, stageId);
  return {
    ...task,
    stageId,
    completedAt: done ? task.completedAt ?? new Date().toISOString() : null,
  };
}

function maybeCompleteFromSubtasks(task: Task, project: Project | undefined): Task {
  if (!project || task.subtasks.length === 0) return task;
  if (!task.subtasks.every((item) => item.done)) return task;
  const doneId = doneStageId(project);
  if (!doneId || task.stageId === doneId) {
    return { ...task, completedAt: task.completedAt ?? new Date().toISOString() };
  }
  return withStageCompletion(task, project, doneId);
}

export function TaskProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [tasks, setTasks] = useState<Task[]>(seedTasks);

  const store = useMemo<Store>(() => {
    return {
      user,
      projects,
      tasks,
      signIn(email, password) {
        const match = users.find((person) => person.email === email.trim().toLowerCase());
        if (!match) return "Use one of the sample accounts shown on this page.";
        if (password.trim().length === 0) return "Enter the sample password.";
        if (password !== "sample") return "The sample password is sample.";
        setUser(match);
        return null;
      },
      signOut() {
        setUser(null);
      },
      createProject(input) {
        if (user?.role !== "manager") return "Only a manager can create a project.";
        const name = input.name.trim();
        if (!name) return "Give the project a name.";
        const members = resolveMembers(input.leadId, input.memberIds);
        if (!members.ok) return members.error;
        const stamp = Date.now();
        const stages = normalizeStages(input.stages, stamp);
        if (typeof stages === "string") return stages;
        const now = new Date().toISOString();
        setProjects((prev) => [
          {
            id: `project-${stamp}`,
            name,
            description: input.description,
            leadId: members.lead.id,
            memberIds: members.memberIds,
            stages,
            createdById: user.id,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        return null;
      },
      updateProject(id, input) {
        if (user?.role !== "manager") return "Only a manager can edit a project.";
        const existing = projects.find((project) => project.id === id);
        if (!existing) return "That project is not in your workspace.";
        const name = input.name.trim();
        if (!name) return "Give the project a name.";
        const members = resolveMembers(input.leadId, input.memberIds);
        if (!members.ok) return members.error;
        const stages = normalizeStages(input.stages, Date.now());
        if (typeof stages === "string") return stages;
        const removedStageIds = existing.stages
          .filter((stage) => !stages.some((next) => next.id === stage.id))
          .map((stage) => stage.id);
        const blocked = removedStageIds.find((stageId) =>
          tasks.some((task) => task.projectId === id && task.stageId === stageId),
        );
        if (blocked) return "Remove or move tasks before deleting a stage that still has work.";
        setProjects((prev) =>
          prev.map((project) =>
            project.id === id
              ? {
                  ...project,
                  name,
                  description: input.description,
                  leadId: members.lead.id,
                  memberIds: members.memberIds,
                  stages,
                  updatedAt: new Date().toISOString(),
                }
              : project,
          ),
        );
        return null;
      },
      createTask(input) {
        if (!user) return "Sign in first.";
        const title = input.title.trim();
        if (!title) return "Give the task a title.";
        const project = projects.find((item) => item.id === input.projectId);
        if (!project) return "Choose a project.";
        if (!hasAccess(user, project)) return "You do not have access to that project.";
        const assigneeId = user.role === "member" ? user.id : input.assigneeId;
        if (!assigneeId || !users.some((person) => person.id === assigneeId)) {
          return "Choose who this task is for.";
        }
        if (user.role === "manager" && !project.memberIds.includes(assigneeId) && project.leadId !== assigneeId) {
          return "That person does not have access to this project.";
        }
        const stageId =
          input.stageId && project.stages.some((stage) => stage.id === input.stageId)
            ? input.stageId
            : project.stages[0]?.id;
        if (!stageId) return "This project has no stages.";
        const priority = input.priority ?? "medium";
        const tags = [...new Set((input.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
        setTasks((prev) => [
          withStageCompletion(
            {
              id: `task-${Date.now()}`,
              title,
              description: input.description,
              projectId: project.id,
              assigneeId,
              stageId,
              priority,
              tags,
              startDate: input.startDate || null,
              dueDate: input.dueDate || null,
              completedAt: null,
              subtasks: [],
              attachments: input.attachments,
              comments: [],
            },
            project,
            stageId,
          ),
          ...prev,
        ]);
        return null;
      },
      updateTask(id, input) {
        if (!user) return "Sign in first.";
        const existing = tasks.find((task) => task.id === id);
        if (!existing) return "That task is not in your workspace.";
        const currentProject = projects.find((item) => item.id === existing.projectId);
        if (!currentProject || !hasAccess(user, currentProject)) return "You do not have access to that task.";
        if (user.role === "member" && existing.assigneeId !== user.id) {
          return "You can only edit tasks assigned to you.";
        }
        const title = input.title.trim();
        if (!title) return "Give the task a title.";
        const nextProjectId = user.role === "manager" ? input.projectId : existing.projectId;
        const project = projects.find((item) => item.id === nextProjectId);
        if (!project) return "Choose a project.";
        if (!hasAccess(user, project)) return "You do not have access to that project.";
        const assigneeId =
          user.role === "member" ? existing.assigneeId : input.assigneeId || existing.assigneeId;
        if (!assigneeId || !users.some((person) => person.id === assigneeId)) {
          return "Choose who this task is for.";
        }
        if (!project.memberIds.includes(assigneeId) && project.leadId !== assigneeId) {
          return "That person does not have access to this project.";
        }
        let stageId = input.stageId;
        if (!stageId || !project.stages.some((stage) => stage.id === stageId)) {
          stageId =
            project.id === existing.projectId && project.stages.some((stage) => stage.id === existing.stageId)
              ? existing.stageId
              : project.stages[0]?.id;
        }
        if (!stageId) return "This project has no stages.";
        const tags = [...new Set((input.tags ?? existing.tags).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
        setTasks((prev) =>
          prev.map((task) => {
            if (task.id !== id) return task;
            return withStageCompletion(
              {
                ...task,
                title,
                description: input.description,
                projectId: project.id,
                assigneeId,
                priority: input.priority ?? task.priority,
                tags,
                startDate: input.startDate !== undefined ? input.startDate || null : task.startDate,
                dueDate: input.dueDate !== undefined ? input.dueDate || null : task.dueDate,
                attachments: input.attachments,
              },
              project,
              stageId!,
            );
          }),
        );
        return null;
      },
      moveTask(id, stageId) {
        setTasks((prev) =>
          prev.map((task) => {
            if (task.id !== id) return task;
            const project = projects.find((item) => item.id === task.projectId);
            if (!project?.stages.some((stage) => stage.id === stageId)) return task;
            return withStageCompletion(task, project, stageId);
          }),
        );
      },
      addComment(taskId, input) {
        if (!user) return "Sign in first.";
        const text = input.body.trim();
        if (!text || text === "<p></p>") return "Write a comment first.";
        const task = tasks.find((item) => item.id === taskId);
        const project = projects.find((item) => item.id === task?.projectId);
        if (!task || !project || !hasAccess(user, project)) return "You cannot comment on this task.";
        if (input.parentId) return "Nested replies are turned off for now.";
        const comment: Comment = {
          id: `comment-${Date.now()}`,
          authorId: user.id,
          body: input.body,
          createdAt: new Date().toISOString(),
          parentId: null,
          attachments: input.attachments ?? [],
        };
        setTasks((prev) =>
          prev.map((item) => (item.id === taskId ? { ...item, comments: [...item.comments, comment] } : item)),
        );
        return null;
      },
      addSubtask(taskId, title) {
        if (!user) return "Sign in first.";
        const text = title.trim();
        if (!text) return "Give the subtask a title.";
        const task = tasks.find((item) => item.id === taskId);
        const project = projects.find((item) => item.id === task?.projectId);
        if (!task || !project || !hasAccess(user, project)) return "You cannot edit this task.";
        setTasks((prev) =>
          prev.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  subtasks: [...item.subtasks, { id: `sub-${Date.now()}`, title: text, done: false }],
                }
              : item,
          ),
        );
        return null;
      },
      toggleSubtask(taskId, subtaskId) {
        if (!user) return "Sign in first.";
        const task = tasks.find((item) => item.id === taskId);
        const project = projects.find((item) => item.id === task?.projectId);
        if (!task || !project || !hasAccess(user, project)) return "You cannot edit this task.";
        setTasks((prev) =>
          prev.map((item) => {
            if (item.id !== taskId) return item;
            const next = {
              ...item,
              subtasks: item.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, done: !sub.done } : sub)),
            };
            return maybeCompleteFromSubtasks(next, project);
          }),
        );
        return null;
      },
      removeSubtask(taskId, subtaskId) {
        if (!user) return "Sign in first.";
        const task = tasks.find((item) => item.id === taskId);
        const project = projects.find((item) => item.id === task?.projectId);
        if (!task || !project || !hasAccess(user, project)) return "You cannot edit this task.";
        setTasks((prev) =>
          prev.map((item) => {
            if (item.id !== taskId) return item;
            const next = { ...item, subtasks: item.subtasks.filter((sub) => sub.id !== subtaskId) };
            return maybeCompleteFromSubtasks(next, project);
          }),
        );
        return null;
      },
    };
  }, [projects, tasks, user]);

  return <TaskContext.Provider value={store}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const store = useContext(TaskContext);
  if (!store) throw new Error("useTasks must be used inside TaskProvider");
  return store;
}

export function personName(id: string) {
  return users.find((person) => person.id === id)?.name ?? "Unassigned";
}

export function stageName(project: Project | undefined, stageId: string) {
  return project?.stages.find((stage) => stage.id === stageId)?.name ?? "Unknown stage";
}

export function canEditTask(user: User | null, task: Task) {
  if (!user) return false;
  if (user.role === "manager") return true;
  return task.assigneeId === user.id;
}

export function subtaskProgress(task: Task) {
  if (task.subtasks.length === 0) return null;
  const done = task.subtasks.filter((item) => item.done).length;
  return { done, total: task.subtasks.length };
}
