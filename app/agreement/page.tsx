import type { Metadata } from "next";
import Link from "next/link";
import { AGREEMENT_VERSION } from "@/lib/content";
import { TEAM_EMAIL } from "@/lib/env";

export const metadata: Metadata = { title: "Participant agreement", description: "What founders in Upepo Kiota agree to, and what Kiota promises them." };

export default function ParticipantAgreement() {
  return (
    <section className="page-head">
      <div className="container reading">
        <span className="eyebrow">Programme</span>
        <h1>Participant agreement</h1>
        <p className="muted">
          A plain-language agreement between founders accepted into a Kiota cohort and Upepo Kiota. Founders accept it
          in their workspace when they join. Version {AGREEMENT_VERSION}.
        </p>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Your work stays yours</h2>
        <ul>
          <li>You and your team keep full ownership of your idea, code, designs, data and anything you build during Kiota.</li>
          <li>Kiota takes <strong>no equity</strong> in your venture. Any investment, equity or paid arrangement with Upepo Ventures or anyone else is agreed separately, in writing, and only if you choose to.</li>
          <li>Kiota may say publicly that your venture took part, and share its name and stage, only with your permission. Outcome numbers are shared only in totals that don&rsquo;t identify you, unless you agree otherwise.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Confidentiality</h2>
        <ul>
          <li>The Kiota team and mentors keep your application, workspace and plans confidential, and mentors agree to the same in the <Link href="/mentors/agreement">mentor agreement</Link>.</li>
          <li>Within a cohort, founders share work with each other. Please treat other founders&rsquo; ideas as you&rsquo;d want yours treated.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>What you commit to</h2>
        <ul>
          <li>Keep your milestones and mentor sessions up to date in your workspace, so the team can help at the right moment.</li>
          <li>Turn up to the mentor sessions you book, or give notice.</li>
          <li>Present your work at your cohort&rsquo;s demo day, if you reach the Launch stage.</li>
          <li>Be honest about what&rsquo;s working and what isn&rsquo;t. Kiota is a place to test ideas, not to perform.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>What Kiota commits to</h2>
        <ul>
          <li>Run the programme as described on the <Link href="/programme">programme page</Link>, with mentors matched to your venture.</li>
          <li>Tell you the next step when you graduate, including any introduction to Upepo Ventures or Upepo Studio, and never make one without telling you.</li>
          <li>Handle your data as described on the <Link href="/privacy">privacy page</Link>.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Leaving</h2>
        <p>
          You can leave Kiota at any time by telling the team at <a href={`mailto:${TEAM_EMAIL}`}>{TEAM_EMAIL}</a>. You
          keep everything you built. Kiota can end a venture&rsquo;s place if this agreement is broken, after talking it
          through with you first.
        </p>
      </div>
    </section>
  );
}
