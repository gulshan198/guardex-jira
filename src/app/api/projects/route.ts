import { NextResponse } from "next/server";
import { mapAdminProject, SAMPLE_GUARDEX_PROJECTS } from "@/lib/guardex-projects";

/**
 * Lists Guardex projects the same way ops_panel does:
 * GET {GUARDEX_API_URL}/api/v1/admin/projects
 *
 * Falls back to sample projects when the prod API is not configured or fails.
 */
export async function GET(request: Request) {
  const apiUrl = (process.env.GUARDEX_API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  const token = process.env.GUARDEX_ADMIN_TOKEN || "";
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const page = searchParams.get("page") || "1";
  const limit = searchParams.get("limit") || "50";

  if (apiUrl && token) {
    try {
      const url = new URL(`${apiUrl}/api/v1/admin/projects`);
      url.searchParams.set("page", page);
      url.searchParams.set("limit", limit);
      if (search) url.searchParams.set("search", search);

      const upstream = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });

      if (upstream.ok) {
        const body = (await upstream.json()) as {
          status?: string;
          data?: { projects?: Array<Parameters<typeof mapAdminProject>[0]> };
          pagination?: unknown;
        };
        const projects = (body.data?.projects ?? []).map(mapAdminProject);
        return NextResponse.json({
          status: "success",
          source: "api",
          data: { projects },
          pagination: body.pagination ?? null,
        });
      }
    } catch {
      // fall through to sample
    }
  }

  const needle = search.trim().toLowerCase();
  const projects = SAMPLE_GUARDEX_PROJECTS.filter((project) => {
    if (!needle) return true;
    return (
      project.name.toLowerCase().includes(needle) ||
      project.description.toLowerCase().includes(needle)
    );
  });

  return NextResponse.json({
    status: "success",
    source: "sample",
    data: { projects },
    pagination: { page: 1, limit: projects.length, total: projects.length, totalPages: 1 },
  });
}
