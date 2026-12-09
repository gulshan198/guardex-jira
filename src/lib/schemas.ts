import { z } from "zod";

export function stripHtml(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isEmptyHtml(html: string) {
  return stripHtml(html).length === 0;
}

export function truncateText(text: string, max = 120) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

export const signInSchema = z.object({
  email: z.string().email("Enter a valid email."),
  password: z.string().min(1, "Enter the sample password."),
});

export const stageSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Name this stage."),
});

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Give the project a name."),
  description: z.string(),
  leadId: z.string().min(1, "Choose a project lead."),
  memberIds: z.array(z.string()).min(1, "Choose who can access this project."),
  stages: z.array(stageSchema).min(1, "Add at least one task stage."),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Give the task a title."),
  description: z.string(),
  projectId: z.string().min(1, "Choose a project."),
  assigneeId: z.string().optional(),
  stageId: z.string().min(1, "Choose a stage."),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  tags: z.array(z.string()),
  startDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

export const commentSchema = z.object({
  body: z
    .string()
    .refine((value) => !isEmptyHtml(value), "Write a comment first."),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type ProjectValues = z.infer<typeof projectSchema>;
export type TaskValues = z.infer<typeof taskSchema>;
export type CommentValues = z.infer<typeof commentSchema>;
