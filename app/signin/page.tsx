import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignInForm from "./SignInForm";
import NotConfigured from "@/components/NotConfigured";
import { getViewer, safeNext } from "@/lib/auth";
import { isConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  link: "That sign-in link has expired or was already used. Request a new one below.",
};

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getViewer()) redirect(next);

  return (
    <section className="page-head">
      <div className="container reading">
        <span className="eyebrow">Your Upepo account</span>
        <h1>Sign in to Kiota</h1>
        <p className="muted">Sign in to apply, follow your application and, once you&rsquo;re in a cohort, use your founder workspace.</p>
        {sp.error && ERRORS[sp.error] && (
          <div className="notice notice-danger" role="alert"><p>{ERRORS[sp.error]}</p></div>
        )}
        {isConfigured ? <SignInForm next={next} /> : <NotConfigured what="Sign-in" />}
      </div>
    </section>
  );
}
