export type JiraRole = "admin" | "user";

export type JiraApiUser = {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: JiraRole;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type JiraApiProject = {
  id: string;
  _id?: string;
  name: string;
  description: string;
  status: string;
  totalCameras?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type MappedJiraUser = {
  id: string;
  name: string;
  email: string;
  role: JiraRole;
  status?: string;
};

export type JiraHistoryChange = {
  field: string;
  from: unknown;
  to: unknown;
};

export type JiraTaskHistory = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: "created" | "updated" | "moved" | "commented" | "subtask";
  changes: JiraHistoryChange[];
  note?: string;
};

export type JiraApiTask = {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  stageId: string;
  priority: "low" | "medium" | "high" | "urgent";
  tags: string[];
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  subtasks: Array<{ id: string; title: string; done: boolean }>;
  attachments: Array<{
    id: string;
    name: string;
    url: string;
    mime: string;
    path?: string;
    size?: number;
  }>;
  comments: Array<{
    id: string;
    authorId: string;
    body: string;
    createdAt: string;
    parentId: string | null;
    attachments: Array<{ id: string; name: string; url: string; mime: string }>;
  }>;
  /** Omitted from list/PATCH; kept optional for older clients. */
  history?: JiraTaskHistory[];
  createdById: string;
  createdAt?: string | null;
  updatedAt?: string | null;
};

/** Slim PATCH body: id + only changed fields. */
export type JiraTaskPatch = {
  id: string;
  updatedAt?: string | null;
  title?: string;
  description?: string;
  projectId?: string;
  assigneeId?: string;
  stageId?: string;
  priority?: JiraApiTask["priority"];
  tags?: string[];
  startDate?: string | null;
  dueDate?: string | null;
  completedAt?: string | null;
  attachments?: JiraApiTask["attachments"];
  subtasks?: JiraApiTask["subtasks"];
};

export type JiraCommentResult = {
  taskId: string;
  comment: JiraApiTask["comments"][number];
  updatedAt?: string | null;
};

export class JiraApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "JiraApiError";
    this.status = status;
  }
}

const TOKEN_KEY = "guardex-jira-access-token";

export function getApiBase() {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  if (!raw) return "";
  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

export function getStoredAccessToken() {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredAccessToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (!token) {
    window.sessionStorage.removeItem(TOKEN_KEY);
    return;
  }
  window.sessionStorage.setItem(TOKEN_KEY, token);
}

export function mapUser(raw: JiraApiUser): MappedJiraUser {
  return {
    id: String(raw._id || raw.id),
    name: raw.name,
    email: raw.email,
    role: raw.role,
    status: raw.status,
  };
}

async function parseJson(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function isAuthEndpoint(path: string) {
  return (
    path.includes("/auth/login") ||
    path.includes("/auth/refresh") ||
    path.includes("/jira/auth/login") ||
    path.includes("/jira/auth/refresh")
  );
}

/** One in-flight refresh so concurrent 401s don't rotate the cookie twice. */
let refreshInFlight: Promise<string> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const data = await apiV1Fetch<{ accessToken?: string }>(
      "/jira/auth/refresh",
      { method: "POST" },
      null,
      { skipAuthRetry: true },
    );
    if (!data.accessToken) {
      setStoredAccessToken(null);
      throw new JiraApiError("Refresh failed", 401);
    }
    setStoredAccessToken(data.accessToken);
    return data.accessToken;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

type ApiV1FetchOptions = {
  /** Skip 401 → refresh → retry (used by login/refresh themselves). */
  skipAuthRetry?: boolean;
};

/** Fetch under `/api/v1` — path should start with `/jira/...` or `/uploads/...`. */
export async function apiV1Fetch<T = unknown>(
  path: string,
  init: RequestInit = {},
  token?: string | null,
  options: ApiV1FetchOptions = {},
): Promise<T> {
  const base = getApiBase();
  if (!base) {
    throw new JiraApiError("NEXT_PUBLIC_API_URL is not set", 0);
  }

  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const access = token === undefined ? getStoredAccessToken() : token;
  if (access) headers.set("Authorization", `Bearer ${access}`);
  else headers.delete("Authorization");

  const url = `${base}/v1${path.startsWith("/") ? path : `/${path}`}`;

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new JiraApiError(
      `Cannot reach ${url}. Check NEXT_PUBLIC_API_URL, server routes, and CORS.`,
      0,
    );
  }

  const json = await parseJson(res);
  if (res.ok) return json as T;

  const error = new JiraApiError(
    (json && (json.message || json.error)) || `Request failed (${res.status})`,
    res.status,
  );

  // Match webapp: on expired access token, refresh via HttpOnly cookie and retry once.
  const canRetry =
    res.status === 401 &&
    !options.skipAuthRetry &&
    !isAuthEndpoint(path) &&
    typeof window !== "undefined";

  if (!canRetry) throw error;

  try {
    const nextToken = await refreshAccessTokenSingleFlight();
    return apiV1Fetch<T>(path, init, nextToken, { skipAuthRetry: true });
  } catch {
    setStoredAccessToken(null);
    throw error;
  }
}

export async function jiraFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
  token?: string | null,
  options?: ApiV1FetchOptions,
): Promise<T> {
  return apiV1Fetch<T>(`/jira${path}`, init, token, options);
}

export async function jiraLogin(email: string, password: string) {
  const data = await jiraFetch<{
    accessToken: string;
    data?: { user?: JiraApiUser };
  }>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
    null,
    { skipAuthRetry: true },
  );

  if (!data.accessToken || !data.data?.user) {
    throw new JiraApiError("Sign in failed", 401);
  }

  setStoredAccessToken(data.accessToken);
  return { user: mapUser(data.data.user), accessToken: data.accessToken };
}

export async function jiraLogout() {
  try {
    await jiraFetch("/auth/logout", { method: "POST" });
  } catch {
    // clear local session even if network fails
  }
  setStoredAccessToken(null);
}

export async function jiraMe() {
  const data = await jiraFetch<{ data?: { user?: JiraApiUser } }>("/auth/me");
  if (!data.data?.user) {
    throw new JiraApiError("Session expired", 401);
  }
  return mapUser(data.data.user);
}

export async function jiraRefresh() {
  return refreshAccessTokenSingleFlight();
}

export async function jiraListUsers() {
  const data = await jiraFetch<{ data?: { users?: JiraApiUser[] } }>("/users");
  return (data.data?.users ?? []).map(mapUser);
}

export async function jiraCreateUser(payload: {
  name: string;
  email: string;
  password: string;
  role?: JiraRole;
}) {
  const data = await jiraFetch<{ data?: { user?: JiraApiUser }; message?: string }>("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!data.data?.user) {
    throw new JiraApiError(data.message || "Could not create user", 500);
  }
  return mapUser(data.data.user);
}

export async function jiraListProjects(search = "") {
  const qs = search ? `?search=${encodeURIComponent(search)}&limit=100` : "?limit=100";
  const data = await jiraFetch<{ data?: { projects?: JiraApiProject[] } }>(`/projects${qs}`);
  return data.data?.projects ?? [];
}

export async function jiraListTasks(params?: {
  projectId?: string;
  assigneeId?: string;
  stageId?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.projectId) qs.set("projectId", params.projectId);
  if (params?.assigneeId) qs.set("assigneeId", params.assigneeId);
  if (params?.stageId) qs.set("stageId", params.stageId);
  const suffix = qs.toString() ? `?${qs}` : "";
  const data = await jiraFetch<{ data?: { tasks?: JiraApiTask[] } }>(`/tasks${suffix}`);
  return data.data?.tasks ?? [];
}

export async function jiraGetTask(id: string) {
  const data = await jiraFetch<{ data?: { task?: JiraApiTask } }>(`/tasks/${id}`);
  if (!data.data?.task) throw new JiraApiError("Task not found", 404);
  return data.data.task;
}

export async function jiraCreateTask(payload: Record<string, unknown>) {
  const data = await jiraFetch<{ data?: { task?: JiraApiTask } }>("/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!data.data?.task) throw new JiraApiError("Create task failed", 500);
  return data.data.task;
}

export async function jiraUpdateTask(id: string, payload: Record<string, unknown>) {
  const data = await jiraFetch<{ data?: { task?: JiraTaskPatch } }>(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!data.data?.task?.id) throw new JiraApiError("Update task failed", 500);
  return data.data.task;
}

export async function jiraAddComment(id: string, body: string, attachments: unknown[] = []) {
  const data = await jiraFetch<{ data?: JiraCommentResult }>(`/tasks/${id}/comments`, {
    method: "POST",
    body: JSON.stringify({ body, attachments }),
  });
  if (!data.data?.taskId || !data.data?.comment) throw new JiraApiError("Comment failed", 500);
  return data.data;
}

export async function fetchJiraSession(): Promise<MappedJiraUser | null> {
  // Like webapp: access token may be missing/expired while refreshTokenJira cookie is still valid.
  if (getStoredAccessToken()) {
    try {
      return await jiraMe();
    } catch {
      // fall through to cookie refresh
    }
  }

  try {
    await jiraRefresh();
    return await jiraMe();
  } catch {
    setStoredAccessToken(null);
    return null;
  }
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

/** Upload via Cloud Armor–friendly path under `/uploads`. Prefer JSON base64. */
export async function jiraUploadAttachment(file: File) {
  const fileBase64 = await fileToBase64(file);
  const data = await apiV1Fetch<{
    data?: {
      id: string;
      name: string;
      path: string;
      mime: string;
      size: number;
      url: string | null;
      expiresAt?: string | null;
    };
  }>("/uploads/jira/attachment", {
    method: "POST",
    body: JSON.stringify({
      fileBase64,
      name: file.name,
      contentType: file.type || "application/octet-stream",
    }),
  });
  if (!data.data?.url && !data.data?.path) {
    throw new JiraApiError("Upload failed", 502);
  }
  return data.data;
}
