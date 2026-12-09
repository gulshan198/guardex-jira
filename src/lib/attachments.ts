import type { Attachment } from "@/lib/task-store";

export const maxAttachmentBytes = 100 * 1024 * 1024;
export const maxAttachments = 4;

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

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
      return { attachments: existing, error: `${file.name} is larger than 100 MB.` };
    }
    const url = await readFile(file);
    next.push({
      id: `file-${Date.now()}-${next.length}-${file.name}`,
      name: file.name,
      url,
      mime: file.type || "application/octet-stream",
    });
  }
  return { attachments: next, error: null };
}
