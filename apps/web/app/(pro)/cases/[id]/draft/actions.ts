"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BriefActionError, saveDraft, updateDraft } from "@/db/mutations";
import { getCase } from "@/db/queries";
import { draftMiseEnDemeure } from "@/lib/draft";
import type { DraftErrorCode } from "@/lib/drafting/generate";
import { db } from "@/lib/db";
import { getCurrentAccount } from "@/lib/session";

export type GenerateDraftState =
  | { draftId: string; error?: undefined }
  | { draftId?: undefined; error: DraftErrorCode | "not_found" };

const CaseIdSchema = z.string().min(1);

/** Algiers calendar date (ISO), used to date the letter. */
function todayInAlgiers(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers" }).format(new Date());
}

/**
 * FR-18 / FR-24 to FR-28: draft a mise en demeure from the case's lawyer brief,
 * validate it server-side, store it (replacing any previous draft).
 */
export async function generateDraftAction(caseId: string): Promise<GenerateDraftState> {
  const account = await getCurrentAccount();
  const id = CaseIdSchema.safeParse(caseId);
  if (!id.success) return { error: "not_found" };

  const found = getCase(db, account.id, id.data);
  if (!found || found.brief.content.kind !== "lawyer") return { error: "not_found" };

  const result = await draftMiseEnDemeure(found.brief.content, id.data, todayInAlgiers());
  if (!result.ok) return { error: result.code };

  try {
    const { draftId } = saveDraft(db, account.id, id.data, {
      title: result.output.title,
      bodyMarkdown: result.output.body_markdown,
      citations: result.output.citations,
      model: result.model,
    });
    revalidatePath(`/cases/${id.data}`, "layout");
    return { draftId };
  } catch (e) {
    if (e instanceof BriefActionError) return { error: "not_found" };
    throw e;
  }
}

export type UpdateDraftState = { updatedAt: string; error?: undefined } | { error: "not_found" | "invalid" };

const EditSchema = z.object({
  caseId: z.string().min(1),
  draftId: z.string().min(1),
  title: z.string().max(300),
  bodyMarkdown: z.string().max(50_000),
});

/** FR-21: debounced autosave from the editor. */
export async function updateDraftAction(input: {
  caseId: string;
  draftId: string;
  title: string;
  bodyMarkdown: string;
}): Promise<UpdateDraftState> {
  const account = await getCurrentAccount();
  const edit = EditSchema.safeParse(input);
  if (!edit.success) return { error: "invalid" };
  const { caseId, draftId, title, bodyMarkdown } = edit.data;
  try {
    return updateDraft(db, account.id, caseId, draftId, { title, bodyMarkdown });
  } catch (e) {
    if (e instanceof BriefActionError) return { error: "not_found" };
    throw e;
  }
}
