import { jiraUploadAttachment } from "@/lib/jira-api";
import type { Attachment } from "@/lib/task-store";

export const maxAttachmentBytes = 25 * 1024 * 1024;
export const maxAttachments = 4;

export async function readAttachments(
  list: FileList | null,
  existing: Attachment[] = [],
): Promise<{ attachments: Attachment[]; error: string | null }> {
  if (!list || list.length === 0) return { attachments: existing, error: null };
  const room = maxAttachments - existing.length;
  if (room <= 0) return { attachments: existing, error: `Up to ${maxAttachments} files.` };
  const files = [...list].slice(0, room);
  const next = [...existing];
  for (const file of files) {
    if (file.size > maxAttachmentBytes) {
      return {
        attachments: existing,
        error: `${file.name} is larger than ${Math.round(maxAttachmentBytes / (1024 * 1024))} MB.`,
      };
    }
    try {
      const uploaded = await jiraUploadAttachment(file);
      next.push({
        id: uploaded.id || `file-${Date.now()}-${next.length}`,
        name: uploaded.name || file.name,
        url: uploaded.url || "",
        mime: uploaded.mime || file.type || "application/octet-stream",
        path: uploaded.path,
        size: uploaded.size ?? file.size,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      return { attachments: existing, error: message };
    }
  }
  return { attachments: next, error: null };
}
