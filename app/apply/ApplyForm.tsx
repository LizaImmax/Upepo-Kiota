"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { submitApplication, type ApplyState } from "./actions";
import SubmitButton from "@/components/SubmitButton";
import { PROJECT_STAGES, RETENTION_MONTHS, TEAM_SIZES } from "@/lib/content";
import { LIMITS, type ApplicationInput } from "@/lib/validate";

type CohortOption = { id: string; name: string };

function Counted({
  id, label, hint, value, max, error, rows, required,
}: { id: keyof typeof LIMITS; label: string; hint?: string; value?: string; max: number; error?: string; rows?: number; required?: boolean }) {
  const [len, setLen] = useState((value ?? "").length);
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : "", `${id}-count`].filter(Boolean).join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>{label}{!required && <span className="muted"> (optional)</span>}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <textarea
        id={id} name={id} rows={rows ?? 5} maxLength={max} required={required} defaultValue={value}
        aria-invalid={Boolean(error)} aria-describedby={described}
        onChange={(e) => setLen(e.target.value.length)}
      />
      <p className="counter" id={`${id}-count`} aria-live="polite">{len} / {max}</p>
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function Text({
  id, label, type = "text", value, error, hint, autoComplete, required = true, maxLength,
}: { id: string; label: string; type?: string; value?: string; error?: string; hint?: string; autoComplete?: string; required?: boolean; maxLength?: number }) {
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{!required && <span className="muted"> (optional)</span>}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <input id={id} name={id} type={type} defaultValue={value} required={required} autoComplete={autoComplete}
        maxLength={maxLength} aria-invalid={Boolean(error)} aria-describedby={described} />
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function ApplyForm({
  initial, cohorts, editId,
}: { initial: Partial<ApplicationInput>; cohorts: CohortOption[]; editId?: string }) {
  const [state, action] = useActionState<ApplyState, FormData>(submitApplication, {});
  const v = { ...initial, ...state.values };
  const e = state.errors ?? {};

  return (
    <form action={action} className="form" noValidate>
      {editId && <input type="hidden" name="id" value={editId} />}
      {state.message && (
        <div className={`notice ${state.errors ? "notice-warning" : "notice-danger"}`} role="alert"><p>{state.message}</p></div>
      )}

      <fieldset>
        <legend>About you</legend>
        <div className="field-row">
          <Text id="contact_name" label="Your name" value={v.contact_name} error={e.contact_name} autoComplete="name" maxLength={100} />
          <Text id="contact_email" label="Email for updates" type="email" value={v.contact_email} error={e.contact_email} autoComplete="email" maxLength={200} />
        </div>
        <div className="field">
          <span className="label" id="team-label">Team</span>
          <div className="radio-row" role="radiogroup" aria-labelledby="team-label" aria-describedby={e.team_size ? "team-error" : undefined}>
            {TEAM_SIZES.map((t) => (
              <label key={t.value}>
                <input type="radio" name="team_size" value={t.value} defaultChecked={v.team_size === t.value} required />
                {t.label}
              </label>
            ))}
          </div>
          {e.team_size && <p className="error" id="team-error">{e.team_size}</p>}
        </div>
      </fieldset>

      <fieldset>
        <legend>Your project</legend>
        <Text id="project_name" label="Project name" value={v.project_name} error={e.project_name} maxLength={100} />
        <Counted id="one_liner" label="In one sentence, what does it do and for whom?" value={v.one_liner} max={200} rows={2} error={e.one_liner} required />
        <div className="field">
          <label htmlFor="stage">Where is it now?</label>
          <select id="stage" name="stage" defaultValue={v.stage ?? ""} required aria-invalid={Boolean(e.stage)} aria-describedby={e.stage ? "stage-error" : undefined}>
            <option value="" disabled>Choose one</option>
            {PROJECT_STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          {e.stage && <p className="error" id="stage-error">{e.stage}</p>}
        </div>
        <Text id="links" label="Links to a repository, demo or portfolio" value={v.links} error={e.links} required={false} maxLength={1000}
          hint="Public links are ideal. Separate several with spaces." />
        <Text id="origin" label="Where did it start?" value={v.origin} error={e.origin} required={false} maxLength={200}
          hint="For example an Upepo lab, an Upepo Teams project, a class or your job." />
      </fieldset>

      <fieldset>
        <legend>What we look for</legend>
        <Counted id="problem" label="The problem, and how you know it's real" required max={3000} value={v.problem} error={e.problem}
          hint="Who has it, how they cope today, and why that isn't good enough. Specific beats big." />
        <Counted id="evidence" label="What works so far" max={3000} value={v.evidence} error={e.evidence}
          hint="A prototype, demo, users, research results. It doesn't need to be polished." />
        <Counted id="learning" label="What you tried, what failed, and what you changed" max={3000} value={v.learning} error={e.learning} />
      </fieldset>

      <fieldset>
        <legend>Cohort and consent</legend>
        <div className="field">
          <label htmlFor="cohort_id">Cohort</label>
          <select id="cohort_id" name="cohort_id" defaultValue={v.cohort_id ?? ""}>
            <option value="">Match me to the next cohort</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="notice">
          <p>
            <strong>Your application is confidential.</strong> Only you and the Kiota review team can read it; it is not
            shared with mentors, investors or anyone else without asking you. If you&rsquo;re not accepted, it is deleted{" "}
            {RETENTION_MONTHS} months after the decision.
          </p>
          <p>Keep secrets out of it: no passwords, API keys or private customer data.</p>
        </div>
        <div className="field">
          <label className="check">
            <input type="checkbox" name="consent" required aria-invalid={Boolean(e.consent)} aria-describedby={e.consent ? "consent-error" : undefined} defaultChecked={Boolean(editId)} />
            <span>
              I agree that the Kiota team may store and review this application as described in the{" "}
              <Link href="/privacy">privacy notice</Link>. I keep ownership of my idea.
            </span>
          </label>
          {e.consent && <p className="error" id="consent-error">{e.consent}</p>}
        </div>
      </fieldset>

      <div className="actions">
        <SubmitButton pendingText="Sending…">{editId ? "Save changes" : "Send application"}</SubmitButton>
        {editId && <Link className="btn btn-ghost" href="/workspace">Cancel</Link>}
      </div>
    </form>
  );
}
