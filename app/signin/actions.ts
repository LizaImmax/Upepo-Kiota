"use server";

import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";
import { safeNext } from "@/lib/auth";

export type SignInState = { status: "idle" | "sent" | "error"; message?: string; email?: string };

export async function sendMagicLink(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(form.get("next"));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) {
    return { status: "error", message: "Enter a valid email address.", email };
  }
  const supabase = await getSupabase();
  if (!supabase) return { status: "error", message: "Sign-in isn't switched on yet.", email };

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    const wait = /rate|seconds/i.test(error.message);
    return {
      status: "error",
      email,
      message: wait ? "Too many sign-in emails. Wait a minute and try again." : "We couldn't send the sign-in email. Try again in a moment.",
    };
  }
  return { status: "sent", email };
}

export async function signOut() {
  const supabase = await getSupabase();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}
