"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabase } from "@/lib/supabase/server";
import { emailTeamNewMentor } from "@/lib/email";

export type MentorState = { message?: string; errors?: Record<string, string>; values?: Record<string, string> };

const AVAIL = ["1h-month", "2h-month", "4h-month"];

export async function submitMentor(_prev: MentorState, form: FormData): Promise<MentorState> {
  const supabase = await getSupabase();
  if (!supabase) return { message: "Mentor sign-ups aren't switched on yet." };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { message: "Your session ended. Sign in again, then send the form." };

  const get = (k: string) => String(form.get(k) ?? "").trim();
  const values = {
    name: get("name"), email: get("email"), role: get("role"), focus: get("focus"),
    experience: get("experience"), link: get("link"), availability: get("availability"),
  };
  const errors: Record<string, string> = {};
  if (values.name.length < 2 || values.name.length > 80) errors.name = "Enter your name (2–80 characters).";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email) || values.email.length > 200) errors.email = "Enter a valid email address.";
  if (values.role.length < 2 || values.role.length > 120) errors.role = "Say what you do (2–120 characters).";
  if (values.focus.length < 2 || values.focus.length > 300) errors.focus = "Say what you can help with (2–300 characters).";
  if (values.experience.length < 30 || values.experience.length > 2000) errors.experience = "Tell us what you've built or run (30–2,000 characters).";
  if (values.link && !/^https:\/\/\S+$/.test(values.link)) errors.link = "Use a link that starts with https://";
  if (!AVAIL.includes(values.availability)) errors.availability = "Choose how much time you can give.";
  if (form.get("agreed") !== "on") errors.agreed = "Please read and accept the mentor agreement.";
  if (Object.keys(errors).length) return { errors, values, message: "Some answers need attention." };

  const { error } = await supabase.from("kiota_mentor_applications").insert({
    ...values,
    link: values.link || null,
    list_publicly: form.get("list_publicly") === "on",
    agreed: true,
  });
  if (error) {
    return {
      values,
      message: /already have a mentor sign-up/.test(error.message)
        ? "You already have a mentor sign-up waiting for the Kiota team. We'll be in touch."
        : "We couldn't save your sign-up. Please try again in a moment.",
    };
  }
  await emailTeamNewMentor(values);
  revalidatePath("/mentors/join");
  redirect("/mentors/join?sent=1");
}
