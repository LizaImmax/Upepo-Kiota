"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { AGREEMENT_VERSION } from "@/lib/content";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGES = ["explore", "build", "validate", "launch", "graduated"];

async function client() {
  const supabase = await getSupabase();
  if (!supabase) redirect("/");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/workspace");
  return supabase;
}

function back(path: string, error?: string): never {
  revalidatePath(path);
  redirect(error ? `${path}?error=${encodeURIComponent(error)}` : path);
}

export async function withdrawApplication(form: FormData) {
  const id = String(form.get("id") ?? "");
  const supabase = await client();
  if (!UUID.test(id)) back("/workspace", "missing");
  const { error } = await supabase.rpc("kiota_withdraw_application", { p_id: id });
  back("/workspace", error ? "withdraw" : undefined);
}

export async function addMilestone(form: FormData) {
  const venture = String(form.get("venture_id") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const stage = String(form.get("stage") ?? "");
  const due = String(form.get("due_on") ?? "");
  const path = `/workspace/${venture}`;
  const supabase = await client();
  if (!UUID.test(venture)) back("/workspace", "missing");
  if (title.length < 2 || title.length > 200 || !STAGES.includes(stage)) back(path, "milestone");
  const { error } = await supabase.from("kiota_milestones").insert({
    venture_id: venture, title, stage, due_on: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null,
  });
  back(path, error ? "milestone" : undefined);
}

export async function toggleMilestone(form: FormData) {
  const id = String(form.get("id") ?? "");
  const venture = String(form.get("venture_id") ?? "");
  const done = form.get("done") === "1";
  const supabase = await client();
  if (!UUID.test(id) || !UUID.test(venture)) back("/workspace", "missing");
  await supabase.from("kiota_milestones").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id);
  back(`/workspace/${venture}`);
}

export async function deleteMilestone(form: FormData) {
  const id = String(form.get("id") ?? "");
  const venture = String(form.get("venture_id") ?? "");
  const supabase = await client();
  if (!UUID.test(id) || !UUID.test(venture)) back("/workspace", "missing");
  await supabase.from("kiota_milestones").delete().eq("id", id);
  back(`/workspace/${venture}`);
}

export async function addSession(form: FormData) {
  const venture = String(form.get("venture_id") ?? "");
  const mentor = String(form.get("mentor_name") ?? "").trim();
  const when = String(form.get("scheduled_at") ?? "");
  const topic = String(form.get("topic") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();
  const path = `/workspace/${venture}`;
  const supabase = await client();
  if (!UUID.test(venture)) back("/workspace", "missing");
  // datetime-local has no zone; sessions are scheduled in Nairobi time (UTC+3).
  const at = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) ? new Date(`${when}:00+03:00`) : null;
  if (mentor.length < 2 || mentor.length > 100 || !at || topic.length > 300 || notes.length > 4000) back(path, "session");
  const { error } = await supabase.from("kiota_sessions").insert({
    venture_id: venture, mentor_name: mentor, scheduled_at: at!.toISOString(), topic, notes,
  });
  back(path, error ? "session" : undefined);
}

export async function deleteSession(form: FormData) {
  const id = String(form.get("id") ?? "");
  const venture = String(form.get("venture_id") ?? "");
  const supabase = await client();
  if (!UUID.test(id) || !UUID.test(venture)) back("/workspace", "missing");
  await supabase.from("kiota_sessions").delete().eq("id", id);
  back(`/workspace/${venture}`);
}

export async function acceptAgreement(form: FormData) {
  const venture = String(form.get("venture_id") ?? "");
  const version = String(form.get("version") ?? "");
  const supabase = await client();
  if (!UUID.test(venture)) back("/workspace", "missing");
  const path = `/workspace/${venture}`;
  if (form.get("accept") !== "on" || version !== AGREEMENT_VERSION) back(path, "agreement");
  const { error } = await supabase.rpc("kiota_accept_agreement", { p_venture: venture, p_version: version });
  revalidatePath(path);
  redirect(error ? `${path}?error=agreement` : `${path}?saved=agreement`);
}
