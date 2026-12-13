import type { Metadata } from "next";
import Link from "next/link";
import { TEAM_EMAIL } from "@/lib/env";

export const metadata: Metadata = { title: "Mentor agreement", description: "What Upepo Kiota mentors agree to, and what Kiota promises them." };

export default function MentorAgreement() {
  return (
    <section className="page-head">
      <div className="container reading">
        <p className="small"><Link href="/mentors">← Mentors</Link></p>
        <span className="eyebrow">Mentors</span>
        <h1>Mentor agreement</h1>
        <p className="muted">A plain-language agreement between Kiota mentors and Upepo Kiota. Upepo Teams and Upepo Network mentors use the same principles.</p>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>As a mentor, you agree to</h2>
        <ul>
          <li><strong>Keep founders&rsquo; work confidential.</strong> Don&rsquo;t share, use or build on a founder&rsquo;s idea, code, data or plans without their written permission.</li>
          <li><strong>Claim no ownership.</strong> Mentoring gives you no rights in a founder&rsquo;s work, and no equity, fee or role unless the founder agrees separately, in writing.</li>
          <li><strong>Declare conflicts.</strong> Tell the Kiota team before a session if you work on, invest in or advise something that competes with a venture you&rsquo;re matched to.</li>
          <li><strong>Turn up and be honest.</strong> Keep the sessions you agree to, or give notice; give practical feedback, including the uncomfortable kind, with respect.</li>
          <li><strong>Treat people fairly.</strong> No harassment, discrimination or pressure of any kind. Founders can raise concerns with the Kiota team at any time.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Kiota agrees to</h2>
        <ul>
          <li>Match you with ventures that fit what you said you can help with, and respect the time you offered.</li>
          <li>List you on the public Mentors page only if you said we may, and remove you whenever you ask.</li>
          <li>Keep your details private as described on the <Link href="/privacy">privacy page</Link>.</li>
        </ul>

        <h2 style={{ fontSize: "1.25rem", marginTop: "1.5rem" }}>Stepping back</h2>
        <p>Mentoring is voluntary. You can stop at any time by telling the Kiota team at <a href={`mailto:${TEAM_EMAIL}`}>{TEAM_EMAIL}</a>. Kiota can end a mentor&rsquo;s place on the roster if this agreement is broken. The confidentiality promise continues after you stop.</p>
      </div>
    </section>
  );
}
