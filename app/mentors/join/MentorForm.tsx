"use client";

import { useActionState } from "react";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import { MENTOR_AVAILABILITY } from "@/lib/content";
import { submitMentor, type MentorState } from "./actions";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {children}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function MentorForm({ email }: { email: string }) {
  const [state, action] = useActionState<MentorState, FormData>(submitMentor, {});
  const e = state.errors ?? {};
  const v = state.values ?? { email };
  const aria = (k: string) => ({ "aria-invalid": Boolean(e[k]), "aria-describedby": e[k] ? `${k}-error` : undefined });

  return (
    <form action={action} className="form" noValidate>
      {state.message && <div className={`notice ${state.errors ? "notice-danger" : "notice-warning"}`} role="alert"><p>{state.message}</p></div>}
      <div className="field-row">
        <Field id="name" label="Your name" error={e.name}>
          <input id="name" name="name" type="text" required minLength={2} maxLength={80} defaultValue={v.name} autoComplete="name" {...aria("name")} />
        </Field>
        <Field id="email" label="Email" error={e.email}>
          <input id="email" name="email" type="email" required maxLength={200} defaultValue={v.email} autoComplete="email" {...aria("email")} />
        </Field>
      </div>
      <Field id="role" label="What you do" hint="As you'd like it shown, e.g. Cloud engineer, Nairobi" error={e.role}>
        <input id="role" name="role" type="text" required maxLength={120} defaultValue={v.role} {...aria("role")} />
      </Field>
      <Field id="focus" label="What you can help founders with" hint="e.g. Architecture and cloud costs, user research, pricing, first sales" error={e.focus}>
        <input id="focus" name="focus" type="text" required maxLength={300} defaultValue={v.focus} {...aria("focus")} />
      </Field>
      <Field id="experience" label="What you've built, run or started" error={e.experience}>
        <textarea id="experience" name="experience" rows={5} required minLength={30} maxLength={2000} defaultValue={v.experience} {...aria("experience")} />
      </Field>
      <div className="field-row">
        <Field id="link" label="Profile link (optional)" hint="LinkedIn, GitHub or a personal site, starting with https://" error={e.link}>
          <input id="link" name="link" type="url" maxLength={300} defaultValue={v.link} {...aria("link")} />
        </Field>
        <Field id="availability" label="Time you can give during a cohort" error={e.availability}>
          <select id="availability" name="availability" required defaultValue={v.availability ?? ""} {...aria("availability")}>
            <option value="" disabled>Choose…</option>
            {MENTOR_AVAILABILITY.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" name="list_publicly" />
        <span>You may list my name, role, focus and profile link on the public Mentors page.</span>
      </label>
      <div className="field">
        <label className="check">
          <input type="checkbox" name="agreed" required {...aria("agreed")} />
          <span>I have read and accept the <Link href="/mentors/agreement" target="_blank">mentor agreement</Link>, including keeping founders&rsquo; ideas confidential.</span>
        </label>
        {e.agreed && <p className="error" id="agreed-error">{e.agreed}</p>}
      </div>
      <div><SubmitButton pendingText="Sending…">Offer to mentor</SubmitButton></div>
    </form>
  );
}
