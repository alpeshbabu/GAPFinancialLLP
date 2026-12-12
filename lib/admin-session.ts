import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAdminSession } from "@/lib/auth";

/** Session for admin server components (deduped per request). Redirects to sign-in when absent. */
export const currentAdmin = cache(async () => {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/sign-in");
  return admin;
});
