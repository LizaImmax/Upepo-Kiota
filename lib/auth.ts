import "server-only";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  email: string;
  isStaff: boolean;
};

/** The signed-in user (verified with Supabase Auth), or null. */
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: staff } = await supabase.rpc("is_kiota_staff");
  return { id: data.user.id, email: data.user.email ?? "", isStaff: staff === true };
}

/** For pages that need a signed-in user: sends visitors to sign in first. */
export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return viewer;
}

/** Only allow same-site relative paths as a post-sign-in destination. */
export function safeNext(value: unknown, fallback = "/workspace"): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}
