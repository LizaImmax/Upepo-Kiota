import "server-only";
import { getSupabase } from "@/lib/supabase/server";

export type Cohort = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  status: "planned" | "open" | "running" | "completed";
  applications_open: string | null;
  applications_close: string | null;
  starts_on: string | null;
  ends_on: string | null;
  seats: number | null;
  published: boolean;
  demo_day: string | null;
  demo_day_details: string;
};

export type Mentor = {
  id: string;
  name: string;
  role: string;
  focus: string;
  link: string | null;
  active: boolean;
  sort_order: number;
};

export type Application = {
  id: string;
  user_id: string;
  cohort_id: string | null;
  contact_name: string;
  contact_email: string;
  project_name: string;
  one_liner: string;
  problem: string;
  evidence: string;
  learning: string;
  stage: "idea" | "prototype" | "first_users" | "regular_use";
  links: string;
  team_size: string;
  origin: string;
  status: "submitted" | "reviewing" | "shortlisted" | "accepted" | "declined" | "withdrawn";
  decision_note: string;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Venture = {
  id: string;
  application_id: string | null;
  user_id: string;
  cohort_id: string | null;
  name: string;
  stage: "explore" | "build" | "validate" | "launch" | "graduated";
  created_at: string;
  next_step: NextStep | null;
  handoff_note: string;
  handoff_at: string | null;
  demo_link: string | null;
  prototype_built: boolean;
  launched: boolean;
  users_reached: number | null;
  funding_raised_kes: number | null;
  outcome_note: string;
  agreement_version: string | null;
  agreement_accepted_at: string | null;
};

export type NextStep = "ventures" | "studio" | "independent" | "paused";

export type MentorApplication = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: string;
  focus: string;
  experience: string;
  link: string | null;
  availability: "1h-month" | "2h-month" | "4h-month";
  list_publicly: boolean;
  status: "new" | "approved" | "declined";
  created_at: string;
};

export const COHORT_FIELDS =
  "id, slug, name, summary, status, applications_open, applications_close, starts_on, ends_on, seats, published, demo_day, demo_day_details";

export async function listCohorts(): Promise<Cohort[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase.from("kiota_cohorts").select(COHORT_FIELDS).order("starts_on", { ascending: false, nullsFirst: true });
  return (data as Cohort[] | null) ?? [];
}

export async function openCohorts(): Promise<Cohort[]> {
  return (await listCohorts()).filter((c) => c.published && c.status === "open");
}

export async function listMentors(): Promise<Mentor[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("kiota_mentors")
    .select("id, name, role, focus, link, active, sort_order")
    .order("sort_order")
    .order("name");
  return (data as Mentor[] | null) ?? [];
}

const DATE_FMT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });
const DATETIME_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi",
});

export function fmtDate(value: string | null | undefined): string {
  if (!value) return "To be announced";
  const d = new Date(value.length === 10 ? value + "T12:00:00Z" : value);
  return Number.isNaN(d.getTime()) ? "To be announced" : DATE_FMT.format(d);
}

export function fmtDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : `${DATETIME_FMT.format(d)} EAT`;
}
