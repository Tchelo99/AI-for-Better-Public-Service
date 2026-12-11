"use server";

import { z } from "zod";
import { askAssistant, type AssistantAnswer } from "@/lib/assistant";

const QuestionSchema = z.string().trim().min(3).max(1000);

export async function askAssistantAction(question: string): Promise<AssistantAnswer> {
  const parsed = QuestionSchema.safeParse(question);
  if (!parsed.success) return { ok: false, code: "refused" };
  return askAssistant(parsed.data);
}
