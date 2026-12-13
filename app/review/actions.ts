"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { emailDecision, emailHandoff, emailMentorApproved } from "@/lib/email";
import { RETENTION_MONTHS } from "@/lib/content";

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
    demo_day: dateOrNull("demo_day"),
    demo_day_details: String(form.get("demo_day_details") ?? "").trim(),
  };
  const valid =
    row.name.length >= 2 && row.name.length <= 80 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug) && row.slug.length <= 60 &&
    row.summary.length <= 1000 && row.demo_day_details.length <= 1000 &&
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

// ---------- Staff and data ----------

export async function addStaff(form: FormData) {
  const { supabase } = await staffClient();
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) back("/review/staff", "error=email");
  const { error } = await supabase.rpc("kiota_add_staff", { p_email: email });
  back("/review/staff", error ? (/no upepo account/i.test(error.message) ? "error=unknown" : "error=staff") : "saved=staff");
}

export async function removeStaff(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("user_id") ?? "");
  if (!UUID.test(id)) back("/review/staff");
  const { error } = await supabase.rpc("kiota_remove_staff", { p_user: id });
  back("/review/staff", error ? "error=self" : "saved=removed");
}

export async function purgeApplications() {
  const { supabase } = await staffClient();
  const { data, error } = await supabase.rpc("kiota_purge_applications", { p_months: RETENTION_MONTHS });
  revalidatePath("/review");
  back("/review/staff", error ? "error=purge" : `purged=${Number(data ?? 0)}`);
}

// ---------- Mentor sign-ups ----------

export async function decideMentor(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!UUID.test(id) || !["approved", "declined"].includes(status)) back("/review/mentors");
  const { error } = await supabase.rpc("kiota_decide_mentor", { p_id: id, p_status: status });
  if (!error && status === "approved") {
    const { data } = await supabase.from("kiota_mentor_applications").select("name, email").eq("id", id).single();
    if (data) await emailMentorApproved(data);
  }
  revalidatePath("/mentors");
  back("/review/mentors", error ? "error=decide" : "saved=1");
}

// ---------- Graduation hand-off and outcomes ----------

export async function saveOutcome(form: FormData) {
  const { supabase } = await staffClient();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) back("/review/ventures");
  const path = `/workspace/${id}`;
  const nextStep = String(form.get("next_step") ?? "");
  const demo = String(form.get("demo_link") ?? "").trim();
  const intOrNull = (k: string) => {
    const raw = String(form.get(k) ?? "").replace(/[,\s]/g, "");
    if (!raw) return null;
    const n = Number(raw);
    return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
  };
  const users = intOrNull("users_reached");
  const funding = intOrNull("funding_raised_kes");
  const handoffNote = String(form.get("handoff_note") ?? "").trim();
  const outcomeNote = String(form.get("outcome_note") ?? "").trim();
  const valid =
    (nextStep === "" || ["ventures", "studio", "independent", "paused"].includes(nextStep)) &&
    (demo === "" || /^https:\/\/\S+$/.test(demo)) &&
    !Number.isNaN(users) && !Number.isNaN(funding) &&
    handoffNote.length <= 2000 && outcomeNote.length <= 2000;
  if (!valid) back(path, "error=outcome");

  const { data: before } = await supabase.from("kiota_ventures").select("next_step, handoff_at, name, application_id").eq("id", id).single();
  const stepChanged = nextStep !== "" && before?.next_step !== nextStep;
  const { error } = await supabase.from("kiota_ventures").update({
    next_step: nextStep || null,
    handoff_note: handoffNote,
    handoff_at: nextStep ? (stepChanged || !before?.handoff_at ? new Date().toISOString() : before.handoff_at) : null,
    demo_link: demo || null,
    prototype_built: form.get("prototype_built") === "on",
    launched: form.get("launched") === "on",
    users_reached: users,
    funding_raised_kes: funding,
    outcome_note: outcomeNote,
  }).eq("id", id);

  if (!error && stepChanged && form.get("notify") === "on" && before?.application_id) {
    const { data: app } = await supabase.from("kiota_applications").select("contact_name, contact_email")
      .eq("id", before.application_id).maybeSingle();
    if (app) await emailHandoff({ ...app, project_name: before.name }, nextStep, handoffNote);
  }
  revalidatePath("/review/ventures");
  revalidatePath("/review/outcomes");
  back(path, error ? "error=outcome" : "saved=outcome");
}
