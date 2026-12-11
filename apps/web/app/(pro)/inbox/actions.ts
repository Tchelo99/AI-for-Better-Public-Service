"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BriefActionError, acceptBrief, declineBrief } from "@/db/mutations";
import { DeclineReasonSchema } from "@/lib/brief";
import { db } from "@/lib/db";
import { getCurrentAccount } from "@/lib/session";

export type ActionState = { error?: "not_found" | "not_new" | "invalid_reason" };

const BriefIdSchema = z.string().min(1);

/** FR-9: accept, create the case, go to the case page. */
export async function acceptBriefAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const account = await getCurrentAccount();
  const briefId = BriefIdSchema.safeParse(formData.get("briefId"));
  if (!briefId.success) return { error: "not_found" };

  let caseId: string;
  try {
    ({ caseId } = acceptBrief(db, account.id, briefId.data));
  } catch (e) {
    if (e instanceof BriefActionError) return { error: e.code };
    throw e;
  }
  console.info(`[brief] accepted ${briefId.data} -> ${caseId} by ${account.id}`);
  revalidatePath("/", "layout");
  redirect(`/cases/${caseId}`);
}

/** FR-8: decline with a reason (hors spécialité, indisponible, autre + texte). */
export async function declineBriefAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const account = await getCurrentAccount();
  const briefId = BriefIdSchema.safeParse(formData.get("briefId"));
  if (!briefId.success) return { error: "not_found" };

  const note = String(formData.get("note") ?? "").trim();
  const reason = DeclineReasonSchema.safeParse({
    code: formData.get("code"),
    ...(note ? { note } : {}),
  });
  if (!reason.success) return { error: "invalid_reason" };

  try {
    declineBrief(db, account.id, briefId.data, reason.data);
  } catch (e) {
    if (e instanceof BriefActionError) return { error: e.code };
    throw e;
  }
  console.info(`[brief] declined ${briefId.data} (${reason.data.code}) by ${account.id}`);
  revalidatePath("/", "layout");
  redirect("/inbox?status=new");
}
