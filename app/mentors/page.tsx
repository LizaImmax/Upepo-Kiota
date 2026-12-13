import type { Metadata } from "next";
import Link from "next/link";
import { listMentors } from "@/lib/data";
import { TEAM_EMAIL } from "@/lib/env";

export const metadata: Metadata = { title: "Mentors", description: "The people who mentor Upepo Kiota founders, and how to become one." };

export default async function Mentors() {
  const mentors = (await listMentors()).filter((m) => m.active);
  const subject = encodeURIComponent("Becoming a Kiota mentor");

  return (
    <>
      <section className="page-head">
        <div className="container reading">
          <span className="eyebrow">Mentors</span>
          <h1>The people in the nest</h1>
          <p className="muted">
            Kiota mentors are builders who have shipped products, run cloud systems or started companies. Each project
            gets regular sessions with a mentor who knows its kind of problem.
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="container">
          {mentors.length === 0 ? (
            <div className="empty">
              <p style={{ margin: 0 }}>Mentors are announced with each cohort.</p>
            </div>
          ) : (
            <ul className="grid grid-3" style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {mentors.map((m) => (
                <li className="card" key={m.id}>
                  <h2 style={{ fontSize: "1.1rem", marginBottom: ".15rem" }}>{m.name}</h2>
                  {m.role && <p className="muted small" style={{ marginBottom: ".5rem" }}>{m.role}</p>}
                  {m.focus && <p className="small">{m.focus}</p>}
                  {m.link && <a className="small" href={m.link} rel="noopener noreferrer">Profile →</a>}
                </li>
              ))}
            </ul>
          )}
          <div className="card" style={{ marginTop: "2rem", maxWidth: "var(--reading)" }}>
            <h2 style={{ fontSize: "1.25rem" }}>Become a mentor</h2>
            <p className="muted">
              We look for people who will give honest, practical feedback for an hour or two a month during a cohort.
              Tell us what you&rsquo;ve built and what you can help with.
            </p>
            <div className="actions">
              <Link className="btn btn-primary" href="/mentors/join">Offer to mentor</Link>
              <Link className="btn btn-ghost" href="/mentors/agreement">Read the mentor agreement</Link>
              <a className="small" href={`mailto:${TEAM_EMAIL}?subject=${subject}`}>Or email the Kiota team</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
