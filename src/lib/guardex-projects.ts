export type GuardexProject = {
  id: string;
  name: string;
  description: string;
  status: string;
  totalCameras?: number;
  createdAt?: string;
  updatedAt?: string;
};

/** Fallback when prod API is unreachable — same shape as ops_panel list items. */
export const SAMPLE_GUARDEX_PROJECTS: GuardexProject[] = [
  {
    id: "674a00000000000000000001",
    name: "Site onboarding",
    description: "Stand up a new Guardex site from empty project to live.",
    status: "active",
    totalCameras: 12,
    createdAt: "2026-11-12T06:30:00.000Z",
    updatedAt: "2026-12-08T04:15:00.000Z",
  },
  {
    id: "674a00000000000000000002",
    name: "Alert delivery",
    description: "Who receives alerts, and whether mail and WhatsApp go out.",
    status: "active",
    totalCameras: 8,
    createdAt: "2026-11-18T09:00:00.000Z",
    updatedAt: "2026-12-07T11:20:00.000Z",
  },
  {
    id: "674a00000000000000000003",
    name: "Shift reports",
    description: "Daily shift summaries, exports, and headcount checks.",
    status: "active",
    totalCameras: 6,
    createdAt: "2026-11-22T08:10:00.000Z",
    updatedAt: "2026-12-06T16:45:00.000Z",
  },
];

export function mapAdminProject(raw: {
  _id: string;
  name: string;
  description?: string;
  status: string;
  totalCameras?: number;
  createdAt?: string;
  updatedAt?: string;
}): GuardexProject {
  return {
    id: raw._id,
    name: raw.name,
    description: raw.description ?? "",
    status: raw.status,
    totalCameras: raw.totalCameras,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function fetchGuardexProjects(signal?: AbortSignal): Promise<{
  projects: GuardexProject[];
  source: "api" | "sample";
}> {
  const res = await fetch("/api/projects", { signal, cache: "no-store" });
  if (!res.ok) {
    return { projects: SAMPLE_GUARDEX_PROJECTS, source: "sample" };
  }
  const json = (await res.json()) as {
    source?: "api" | "sample";
    data?: { projects?: GuardexProject[] };
  };
  const projects = json.data?.projects ?? SAMPLE_GUARDEX_PROJECTS;
  return { projects, source: json.source === "api" ? "api" : "sample" };
}
