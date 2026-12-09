"use client";

import { FileIcon, ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { maxAttachmentBytes, maxAttachments, readAttachments } from "@/lib/attachments";
import type { Attachment } from "@/lib/task-store";

export function AttachmentList({
  attachments,
  onChange,
  editable = true,
}: {
  attachments: Attachment[];
  onChange?: (attachments: Attachment[]) => void;
  editable?: boolean;
}) {
  const { toast } = useToast();

  return (
    <div className="grid gap-2">
      {editable ? (
        <>
          <input
            type="file"
            multiple
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
            onChange={(event) => {
              void readAttachments(event.target.files, attachments).then((result) => {
                if (result.error) {
                  toast({ title: "Upload failed", description: result.error, variant: "destructive" });
                  return;
                }
                onChange?.(result.attachments);
                event.target.value = "";
              });
            }}
          />
          <p className="text-xs text-muted-foreground">
            Up to {maxAttachments} files, {Math.round(maxAttachmentBytes / (1024 * 1024))} MB each. They stay in this
            browser session.
          </p>
        </>
      ) : null}
      {attachments.length === 0 ? (
        !editable ? <p className="text-sm text-muted-foreground">No attachments.</p> : null
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {attachments.map((file) => {
            const image = file.mime.startsWith("image/");
            return (
              <li key={file.id} className="overflow-hidden rounded-lg border border-border bg-background">
                {image ? (
                  <img src={file.url} alt={file.name} className="h-28 w-full object-cover" />
                ) : (
                  <a
                    href={file.url}
                    download={file.name}
                    className="flex h-28 flex-col items-center justify-center gap-2 px-3 text-center text-xs text-muted-foreground hover:text-foreground"
                  >
                    <FileIcon className="size-6" />
                    <span className="line-clamp-2">{file.name}</span>
                  </a>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border px-2 py-1.5">
                  <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
                    {image ? <ImageIcon className="size-3 shrink-0" /> : null}
                    <span className="truncate">{file.name}</span>
                  </p>
                  {editable ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-6 shrink-0"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => onChange?.(attachments.filter((item) => item.id !== file.id))}
                    >
                      <X className="size-3.5" />
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
