import "server-only";
import { revalidatePath } from "next/cache";

/** Regenerate the statically rendered public pages after an admin content/settings change. */
export function revalidateSite() {
  revalidatePath("/", "layout");
}
