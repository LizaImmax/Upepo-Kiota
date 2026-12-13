import type { Metadata } from "next";
import Link from "next/link";
import MentorForm from "./MentorForm";
import NotConfigured from "@/components/NotConfigured";
import { getViewer } from "@/lib/auth";
import { isConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Become a mentor", description: "Offer to mentor Upepo Kiota founders." };

export default async function JoinMentors({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const sp = await searchParams;
  const viewer = isConfigured ? await getViewer() : null;
  return (
    <section className="page-head">
      <div className="container">
        <div className="reading">
          <p className="small"><Link href="/mentors">← Mentors</Link></p>
          <span className="eyebrow">Mentors</span>
          <h1>Become a Kiota mentor</h1>
          <p className="muted">
            Kiota mentors give honest, practical feedback for an hour or a few a month during a cohort. Tell us what
            you&rsquo;ve built and what you can help with. The Kiota team reads every offer and gets back to you.
          </p>
        </div>
        <div className="reading" style={{ marginTop: "1.5rem" }}>
          {!isConfigured ? (
            <NotConfigured what="Mentor sign-up" />
          ) : sp.sent ? (
            <div className="notice notice-success" role="status">
              <p><strong>Thank you.</strong> Your offer is with the Kiota team. We&rsquo;ll email you once we&rsquo;ve read it.</p>
            </div>
          ) : !viewer ? (
            <div className="card">
              <p>Sign in with your email first, so we can reply and you can use the same account if you join a cohort as a mentor.</p>
              <Link className="btn btn-primary" href="/signin?next=/mentors/join">Sign in to continue</Link>
            </div>
          ) : (
            <MentorForm email={viewer.email} />
          )}
        </div>
      </div>
    </section>
  );
}
