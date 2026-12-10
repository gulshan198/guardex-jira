"use client";

import { ChevronLeft, ChevronRight, FileIcon, Film, ImageIcon, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { maxAttachmentBytes, maxAttachments, readAttachments } from "@/lib/attachments";
import type { Attachment } from "@/lib/task-store";
import { cn } from "@/lib/utils";

function isImageMime(mime: string, name: string) {
  if (mime.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
}

function isVideoMime(mime: string, name: string) {
  if (mime.startsWith("video/")) return true;
  return /\.(mp4|webm|ogg|mov|m4v)$/i.test(name);
}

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
  const [uploading, setUploading] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightbox = lightboxIndex == null ? null : attachments[lightboxIndex] ?? null;
  const hasPrev = lightboxIndex != null && lightboxIndex > 0;
  const hasNext = lightboxIndex != null && lightboxIndex < attachments.length - 1;

  const goPrev = () => {
    setLightboxIndex((current) => (current == null || current <= 0 ? current : current - 1));
  };
  const goNext = () => {
    setLightboxIndex((current) =>
      current == null || current >= attachments.length - 1 ? current : current + 1,
    );
  };

  useEffect(() => {
    if (lightboxIndex == null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowLeft") {
        setLightboxIndex((current) => (current == null || current <= 0 ? current : current - 1));
      }
      if (event.key === "ArrowRight") {
        setLightboxIndex((current) =>
          current == null || current >= attachments.length - 1 ? current : current + 1,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, attachments.length]);

  const openPreview = useMemo(
    () => (file: Attachment) => {
      const index = attachments.findIndex((item) => item.id === file.id);
      if (index >= 0) setLightboxIndex(index);
    },
    [attachments],
  );

  return (
    <div className="grid gap-2">
      {editable ? (
        <>
          <input
            type="file"
            multiple
            accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip"
            disabled={uploading}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground disabled:opacity-60"
            onChange={(event) => {
              const files = event.target.files;
              setUploading(true);
              void readAttachments(files, attachments)
                .then((result) => {
                  if (result.error) {
                    toast({ title: "Upload failed", description: result.error, variant: "destructive" });
                    return;
                  }
                  onChange?.(result.attachments);
                })
                .finally(() => {
                  setUploading(false);
                  event.target.value = "";
                });
            }}
          />
          <p className="text-xs text-muted-foreground">
            {uploading
              ? "Uploading to Guardex storage…"
              : `Up to ${maxAttachments} files, ${Math.round(maxAttachmentBytes / (1024 * 1024))} MB each.`}
          </p>
        </>
      ) : null}
      {attachments.length === 0 ? (
        !editable ? <p className="text-sm text-muted-foreground">No attachments.</p> : null
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {attachments.map((file) => {
            const image = isImageMime(file.mime, file.name);
            const video = !image && isVideoMime(file.mime, file.name);
            return (
              <li key={file.id} className="overflow-hidden rounded-lg border border-border bg-background">
                {image ? (
                  <button
                    type="button"
                    className="block w-full"
                    onClick={() => openPreview(file)}
                    aria-label={`Preview ${file.name}`}
                  >
                    <img src={file.url} alt={file.name} className="h-28 w-full object-cover" />
                  </button>
                ) : video ? (
                  <button
                    type="button"
                    className="relative block w-full"
                    onClick={() => openPreview(file)}
                    aria-label={`Preview ${file.name}`}
                  >
                    <video
                      src={file.url}
                      className="h-28 w-full object-cover"
                      muted
                      playsInline
                      preload="metadata"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                      <Film className="size-7 text-white drop-shadow" />
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openPreview(file)}
                    className="flex h-28 w-full flex-col items-center justify-center gap-2 px-3 text-center text-xs text-muted-foreground hover:text-foreground"
                  >
                    <FileIcon className="size-6" />
                    <span className="line-clamp-2">{file.name}</span>
                  </button>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border px-2 py-1.5">
                  <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
                    {image ? <ImageIcon className="size-3 shrink-0" /> : null}
                    {video ? <Film className="size-3 shrink-0" /> : null}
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

      {lightbox && lightboxIndex != null ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.name}
          onClick={() => setLightboxIndex(null)}
        >
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="absolute top-1/2 left-3 z-10 size-10 -translate-y-1/2 bg-background/80 text-foreground disabled:opacity-40 sm:left-6"
            aria-label="Previous attachment"
            disabled={!hasPrev}
            onClick={(event) => {
              event.stopPropagation();
              goPrev();
            }}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="absolute top-1/2 right-3 z-10 size-10 -translate-y-1/2 bg-background/80 text-foreground disabled:opacity-40 sm:right-6"
            aria-label="Next attachment"
            disabled={!hasNext}
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
          >
            <ChevronRight className="size-5" />
          </Button>

          <div
            className="relative max-h-[90dvh] max-w-[min(100%,56rem)] overflow-hidden rounded-xl bg-card shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 z-10 size-8 bg-background/80"
              aria-label="Close preview"
              onClick={() => setLightboxIndex(null)}
            >
              <X className="size-4" />
            </Button>
            {isImageMime(lightbox.mime, lightbox.name) ? (
              <img
                src={lightbox.url}
                alt={lightbox.name}
                className="max-h-[85dvh] w-auto max-w-full object-contain"
              />
            ) : isVideoMime(lightbox.mime, lightbox.name) ? (
              <video
                key={lightbox.id}
                src={lightbox.url}
                controls
                autoPlay
                className="max-h-[85dvh] w-auto max-w-full"
              />
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-8 py-10 text-center">
                <FileIcon className="size-10 text-muted-foreground" />
                <p className="text-sm font-medium">{lightbox.name}</p>
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href={lightbox.url} target="_blank" rel="noreferrer">
                    Open file
                  </a>
                </Button>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2 text-sm text-muted-foreground">
              <p className="min-w-0 truncate">{lightbox.name}</p>
              <p className="shrink-0 tabular-nums">
                {lightboxIndex + 1} / {attachments.length}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
