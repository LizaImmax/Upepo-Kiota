import { PROJECT_STAGES, TEAM_SIZES } from "@/lib/content";

export type ApplicationInput = {
  cohort_id: string | null;
  contact_name: string;
  contact_email: string;
  project_name: string;
  one_liner: string;
  problem: string;
  evidence: string;
  learning: string;
  stage: string;
  links: string;
  team_size: string;
  origin: string;
};

export type FieldErrors = Partial<Record<keyof ApplicationInput | "consent", string>>;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const LIMITS = {
  contact_name: [2, 100],
  project_name: [2, 100],
  one_liner: [10, 200],
  problem: [30, 3000],
  evidence: [0, 3000],
  learning: [0, 3000],
  links: [0, 1000],
  origin: [0, 200],
} as const;

// Catches obvious secrets pasted into an application before they're stored.
const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/,
];

export function parseApplication(form: FormData): { input: ApplicationInput; errors: FieldErrors; consent: boolean } {
  const cohort = str(form, "cohort_id");
  const input: ApplicationInput = {
    cohort_id: UUID.test(cohort) ? cohort : null,
    contact_name: str(form, "contact_name"),
    contact_email: str(form, "contact_email").toLowerCase(),
    project_name: str(form, "project_name"),
    one_liner: str(form, "one_liner"),
    problem: str(form, "problem"),
    evidence: str(form, "evidence"),
    learning: str(form, "learning"),
    stage: str(form, "stage"),
    links: str(form, "links"),
    team_size: str(form, "team_size"),
    origin: str(form, "origin"),
  };
  const consent = form.get("consent") === "on";
  const errors: FieldErrors = {};

  for (const [k, [min, max]] of Object.entries(LIMITS) as [keyof typeof LIMITS, readonly [number, number]][]) {
    const v = input[k];
    if (min > 0 && v.length === 0) errors[k] = "This is required.";
    else if (v.length < min) errors[k] = `Write at least ${min} characters.`;
    else if (v.length > max) errors[k] = `Keep this under ${max} characters.`;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.contact_email) || input.contact_email.length > 200) {
    errors.contact_email = "Enter a valid email address.";
  }
  if (!PROJECT_STAGES.some((s) => s.value === input.stage)) errors.stage = "Choose where the project is now.";
  if (!TEAM_SIZES.some((s) => s.value === input.team_size)) errors.team_size = "Choose your team size.";
  if (!consent) errors.consent = "Please confirm before sending.";

  for (const k of ["problem", "evidence", "learning", "links", "one_liner"] as const) {
    if (SECRET_PATTERNS.some((re) => re.test(input[k]))) {
      errors[k] = "This looks like it contains a password, key or token. Remove it before sending.";
    }
  }
  return { input, errors, consent };
}
