"use client";

import { useActionState } from "react";
import { sendMagicLink, type SignInState } from "./actions";
import SubmitButton from "@/components/SubmitButton";

export default function SignInForm({ next }: { next: string }) {
  const [state, action] = useActionState<SignInState, FormData>(sendMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div className="notice notice-success" role="status">
        <p>
          <strong>Check your inbox.</strong> We sent a sign-in link to {state.email}. Open it on this device to continue.
          It can take a minute to arrive; check spam if you don&rsquo;t see it.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="form" style={{ maxWidth: 440 }} noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "email-error" : "email-hint"}
        />
        {state.status === "error" ? (
          <p className="error" id="email-error" role="alert">{state.message}</p>
        ) : (
          <p className="hint" id="email-hint">We&rsquo;ll email you a link; no password needed. Use the same email as your Upepo Labs account if you have one.</p>
        )}
      </div>
      <div>
        <SubmitButton pendingText="Sending…">Email me a sign-in link</SubmitButton>
      </div>
    </form>
  );
}
