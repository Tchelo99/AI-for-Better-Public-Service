/**
 * Notary document checklists, one data file per deed type (FR-31).
 * Indicative only: every list is marked "à valider par un notaire" until a notary
 * reviews it. Item ids are referenced by notary briefs (`documentsInHand[].type`,
 * `documentsMissing[]`).
 */
import { z } from "zod";
import {
  DeedTypeSchema,
  type DeedType,
  type DocumentRef,
  type NotaryBrief,
} from "@/lib/brief";
import apartmentSale from "./apartment_sale.json";
import inheritance from "./inheritance.json";

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const ChecklistSchema = z.object({
  deedType: DeedTypeSchema,
  title: z.string().min(1),
  validatedByNotary: z.boolean(),
  validationNote: z.string().min(1),
  items: z.array(ChecklistItemSchema).min(1),
});
export type Checklist = z.infer<typeof ChecklistSchema>;

const CHECKLISTS: Record<DeedType, Checklist> = {
  apartment_sale: ChecklistSchema.parse(apartmentSale),
  inheritance: ChecklistSchema.parse(inheritance),
};

export function getChecklist(deedType: DeedType): Checklist {
  return CHECKLISTS[deedType];
}

export type ChecklistItemStatus = ChecklistItem & {
  status: "received" | "missing";
  /** The client's document matching this item, when received. */
  document?: DocumentRef;
};

/**
 * Checklist completeness for a notary brief (FR-17). An item is received when a
 * document in hand has its id as type; every other item is missing, whether the
 * brief lists it in `documentsMissing` or not.
 */
export function checklistStatus(brief: NotaryBrief) {
  const checklist = getChecklist(brief.deedType);
  const items: ChecklistItemStatus[] = checklist.items.map((item) => {
    const document = brief.documentsInHand.find((d) => d.type === item.id);
    return document
      ? { ...item, status: "received", document }
      : { ...item, status: "missing" };
  });
  const received = items.filter((i) => i.status === "received").length;
  return { checklist, items, received, total: items.length };
}
