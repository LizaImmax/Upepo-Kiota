"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { emailDecision } from "@/lib/email";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function staffClient() {
  const supabase = await getSupabase();
  if (!supabase) redirect("/");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/review");
  const { data: staff } = await supabase.rpc("is_kiota_staff");
  if (staff !== true) redirect("/workspace");
  return { supabase, userId: data.user.id };
}

function back(path: string, query?: string): never {
  revalidatePath(path);
  redirect(query ? `${path}?${query}` : path);
}

const score = (f: FormData, k: string) => {
  const n = Number(f.get(k));
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

export async function saveReview(form: FormData) {
  const id = String(form.get("application_id") ?? "");
  const { supabase, userId } = await staffClient();
  if (!UUID.test(id)) back("/review");
  const path = `/review/${id}`;
  const p = score(form, "problem_score"), w = score(form, "works_score"), l = score(form, "learning_score");
  const note = String(form.get("note") ?? "").trim();
  if (!p || !w || !l || note.length > 2000) back(path, "error=score");
  const { error } = await supabase.from("kiota_reviews").upsert(
    { application_id: id, reviewer_id: userId, problem_score: p, works_score: w, learning_score: l, note, updated_at: new Date().toISOString() },
    { onConflict: "application_id,reviewer_id" },
  );
  back(path, error ? "error=score" : "saved=score");
}

export async function decide(form: FormData) {
  const id = String(form.get("application_id") ?? "");
  const status = String(form.get("status") ?? "");
  const note = String(form.get("decision_note") ?? "").trim();
  const notify = form.get("notify") === "on";
  const { supabase } = await staffClient();
  if (!UUID.test(id)) back("/review");
  const path = `/review/${id}`;
  if (!["reviewing", "shortlisted", "accepted", "declined"].includes(status) || note.length > 2000) back(path, "error=decision");

  const { error } = await supabase.rpc("kiota_decide", { p_id: id, p_status: status, p_note: note });
  if (error) back(path, "error=decision");

  if (notify) {
    const { data } = await supabase.from("kiota_applications").select("contact_name, contact_email, project_name").eq("id", id).single();
    if (data) await emailDecision(data, status, note);
  }
  revalidatePath("/review");
  back(path, "saved=decision");
}

export async function setVentureStage(form: FormData) {
  const id = String(form.get("id") ?? "");
  const stage = String(form.get("stage") ?? "");
  const { supabase } = await staffClient();
  if (!UUID.test(id) || !["explore", "build", "validate", "launch", "graduated"].includes(stage)) back("/review/ventures");
  const { error } = await supabase.from("kiota_ventures").update({ stage }).eq("id", id);
  revalidatePath("/review/ventures");
  back(`/workspace/${id}`, error ? "error=stage" : undefined);
}

export async function saveCohort(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("id") ?? "");
  const dateOrNull = (k: string) => {
    const v = String(form.get(k) ?? "");
    return DATE.test(v) ? v : null;
  };
  const seatsRaw = String(form.get("seats") ?? "").trim();
  const seats = seatsRaw ? Number(seatsRaw) : null;
  const row = {
    name: String(form.get("name") ?? "").trim(),
    slug: String(form.get("slug") ?? "").trim().toLowerCase(),
    summary: String(form.get("summary") ?? "").trim(),
    status: String(form.get("status") ?? "planned"),
    applications_open: dateOrNull("applications_open"),
    applications_close: dateOrNull("applications_close"),
    starts_on: dateOrNull("starts_on"),
    ends_on: dateOrNull("ends_on"),
    seats: seats !== null && Number.isInteger(seats) && seats > 0 && seats <= 500 ? seats : null,
    published: form.get("published") === "on",
  };
  const valid =
    row.name.length >= 2 && row.name.length <= 80 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug) && row.slug.length <= 60 &&
    row.summary.length <= 1000 &&
    ["planned", "open", "running", "completed"].includes(row.status);
  if (!valid) back("/review/cohorts", `error=cohort${id ? `&edit=${id}` : ""}`);

  const { error } = UUID.test(id)
    ? await supabase.from("kiota_cohorts").update(row).eq("id", id)
    : await supabase.from("kiota_cohorts").insert(row);
  revalidatePath("/cohorts");
  revalidatePath("/programme");
  revalidatePath("/");
  back("/review/cohorts", error ? (/duplicate|unique/i.test(error.message) ? "error=slug" : "error=cohort") : "saved=1");
}

export async function saveMentor(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("id") ?? "");
  const link = String(form.get("link") ?? "").trim();
  const row = {
    name: String(form.get("name") ?? "").trim(),
    role: String(form.get("role") ?? "").trim(),
    focus: String(form.get("focus") ?? "").trim(),
    link: link ? link : null,
    active: form.get("active") === "on",
    sort_order: Number.isInteger(Number(form.get("sort_order"))) ? Number(form.get("sort_order")) : 0,
  };
  const valid = row.name.length >= 2 && row.name.length <= 80 && row.role.length <= 120 && row.focus.length <= 300 &&
    (row.link === null || /^https:\/\/\S+$/.test(row.link));
  if (!valid) back("/review/mentors", "error=mentor");
  const { error } = UUID.test(id)
    ? await supabase.from("kiota_mentors").update(row).eq("id", id)
    : await supabase.from("kiota_mentors").insert(row);
  revalidatePath("/mentors");
  back("/review/mentors", error ? "error=mentor" : "saved=1");
}

export async function deleteMentor(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("id") ?? "");
  if (UUID.test(id)) await supabase.from("kiota_mentors").delete().eq("id", id);
  revalidatePath("/mentors");
  back("/review/mentors");
}
