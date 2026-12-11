/**
 * Notary document checklists, one data file per deed type (FR-31).
 * Indicative only: every list is marked "à valider par un notaire" until a notary
 * reviews it. Item ids are referenced by notary briefs (`documentsInHand[].type`,
 * `documentsMissing[]`).
 */
import { z } from "zod";
import { DeedTypeSchema, type DeedType } from "@/lib/brief";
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
