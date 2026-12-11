/**
 * Demo accounts. FICTIONAL people only: never use real names or details.
 * The cookie-based switcher (T5) picks one of these; the DB seed (T4) uses the same ids.
 */
import type { Profession } from "@/lib/brief";

export type { Profession };

export interface DemoAccount {
  id: string;
  profession: Profession;
  firstName: string;
  lastName: string;
  wilaya: string;
  fictional: true;
}

export const DEMO_ACCOUNTS: Record<Profession, DemoAccount> = {
  lawyer: {
    id: "pro-lawyer-ferhat",
    profession: "lawyer",
    firstName: "Lina",
    lastName: "Ferhat",
    wilaya: "Blida",
    fictional: true,
  },
  notary: {
    id: "pro-notary-bouzid",
    profession: "notary",
    firstName: "Samir",
    lastName: "Bouzid",
    wilaya: "Alger",
    fictional: true,
  },
};

export const DEFAULT_PROFESSION: Profession = "lawyer";
