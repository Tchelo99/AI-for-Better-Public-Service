"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ProfessionSchema } from "@/lib/brief";
import { DEMO_ACCOUNT_COOKIE } from "@/lib/session";

/** Demo switcher (FR-2): stores the chosen demo account in a cookie, back to home. */
export async function switchDemoAccount(formData: FormData) {
  const profession = ProfessionSchema.parse(formData.get("profession"));
  (await cookies()).set(DEMO_ACCOUNT_COOKIE, profession, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}
