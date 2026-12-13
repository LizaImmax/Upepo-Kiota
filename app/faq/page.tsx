import type { Metadata } from "next";
import Link from "next/link";
import { FAQ } from "@/lib/content";

export const metadata: Metadata = { title: "FAQ", description: "Common questions about applying to Upepo Kiota." };

export default function FaqPage() {
  return (
    <section className="page-head">
      <div className="container">
        <span className="eyebrow">Questions</span>
        <h1>Common questions</h1>
        <div className="faq" style={{ marginTop: "1.5rem" }}>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <p style={{ marginTop: "2rem" }}>
          Still unsure? <Link href="/apply">Start an application</Link>; you can edit it until we begin reviewing.
        </p>
      </div>
    </section>
  );
}
