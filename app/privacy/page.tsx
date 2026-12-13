import type { Metadata } from "next";
import Link from "next/link";
import { RETENTION_MONTHS } from "@/lib/content";
import { TEAM_EMAIL } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy", description: "What Upepo Kiota collects and why." };

export default function Privacy() {
  return (
    <section className="page-head">
      <div className="container reading">
        <span className="eyebrow">Privacy</span>
        <h1>What Kiota collects and why</h1>
        <p className="muted">
          This page covers Upepo Kiota. It sits alongside the privacy policy of the Upepo ecosystem, which is being
          finalised with a lawyer.
        </p>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>What we collect</h2>
        <ul>
          <li><strong>Your account:</strong> your email address, used to sign you in. Your Upepo account is shared with Upepo Labs.</li>
          <li><strong>Your application:</strong> your name, contact email and the answers you give about your project.</li>
          <li><strong>Your workspace:</strong> milestones and mentor sessions you or the Kiota team add once you join a cohort, when you accepted the participant agreement, and the outcomes the team records (such as whether you launched and any funding raised).</li>
          <li><strong>Mentor sign-ups:</strong> if you offer to mentor, your name, email, role, experience, profile link and whether we may list you publicly.</li>
          <li><strong>Review notes:</strong> the scores and notes reviewers write about applications. These are internal.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Who sees it</h2>
        <p>
          Only you and the Kiota review team. Your application is confidential: we don&rsquo;t sell your data, and we
          don&rsquo;t share your application with mentors, investors, other Upepo programmes or anyone else without asking
          you first. Mentors only see what you share with them, and they agree to keep it confidential in the{" "}
          <Link href="/mentors/agreement">mentor agreement</Link>. Outcomes are only ever published as totals that
          don&rsquo;t identify you.
        </p>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>How long we keep it</h2>
        <ul>
          <li>Applications that are declined or withdrawn are deleted, with their review notes, {RETENTION_MONTHS} months after the decision.</li>
          <li>Accepted applications are kept with the venture for as long as it is part of Kiota, and you can ask us to delete them after.</li>
          <li>Your account is shared with Upepo Labs and stays until you ask us to delete it.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Services we use</h2>
        <ul>
          <li>Supabase, to store accounts and applications</li>
          <li>Vercel, to host this site</li>
          <li>Resend, to send application emails</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Your choices</h2>
        <p>
          You can edit your application until review starts, and withdraw it at any time before a decision. To see,
          correct or delete everything we hold about you, email <a href={`mailto:${TEAM_EMAIL}`}>{TEAM_EMAIL}</a>.
          You can ask us to delete your application at any time.
        </p>
        <p className="muted small">Don&rsquo;t put passwords, API keys or private customer data in your application.</p>
      </div>
    </section>
  );
}
