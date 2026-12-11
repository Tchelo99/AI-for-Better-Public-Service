/**
 * Demo session: no real auth in the MVP. A cookie picks one of the two fictional
 * demo accounts (lawyer / notary). Reading it makes the caller dynamic, so callers
 * render inside <Suspense> (Next 16 Cache Components).
 */
import "server-only";
import { cookies } from "next/headers";
import { ProfessionSchema } from "@/lib/brief";
import {
  DEFAULT_PROFESSION,
  DEMO_ACCOUNTS,
  type DemoAccount,
} from "@/lib/demo-accounts";

export const DEMO_ACCOUNT_COOKIE = "tajma3t_demo_account";

export async function getCurrentAccount(): Promise<DemoAccount> {
  const value = (await cookies()).get(DEMO_ACCOUNT_COOKIE)?.value;
  const parsed = ProfessionSchema.safeParse(value);
  return DEMO_ACCOUNTS[parsed.success ? parsed.data : DEFAULT_PROFESSION];
}
