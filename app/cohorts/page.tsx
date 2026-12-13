import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate, listCohorts } from "@/lib/data";

export const metadata: Metadata = { title: "Cohorts", description: "Upepo Kiota cohorts: open, upcoming, running and past." };

const LABEL = { open: "Applications open", planned: "Planned", running: "Running", completed: "Completed" } as const;

export default async function Cohorts() {
  const cohorts = (await listCohorts()).filter((c) => c.published);
  const order = ["open", "planned", "running", "completed"] as const;

  return (
    <section className="page-head">
      <div className="container">
        <span className="eyebrow">Cohorts</span>
        <h1>Kiota cohorts</h1>
        <p className="muted reading">
          Each cohort is a small group of projects that move through the programme together, with mentors and a shared demo day.
        </p>
        {cohorts.length === 0 ? (
          <div className="empty" style={{ marginTop: "1.5rem" }}>
            <p style={{ marginBottom: ".75rem" }}>The first Kiota cohort hasn&rsquo;t been announced yet.</p>
            <Link className="btn btn-primary" href="/apply">Apply now and we&rsquo;ll match you to it</Link>
          </div>
        ) : (
          order.map((status) => {
            const group = cohorts.filter((c) => c.status === status);
            if (!group.length) return null;
            return (
              <div key={status} style={{ marginTop: "2rem" }}>
                <h2 style={{ fontSize: "1.3rem" }}>{LABEL[status]}</h2>
                <div className="grid grid-3">
                  {group.map((c) => (
                    <Link className="card card-link" key={c.id} href={`/cohorts/${c.slug}`}>
                      <span className={`badge badge-${c.status}`}>{LABEL[c.status]}</span>
                      <h3 style={{ marginTop: ".6rem" }}>{c.name}</h3>
                      {c.summary && <p className="muted small">{c.summary}</p>}
                      <p className="small" style={{ margin: 0 }}>
                        {fmtDate(c.starts_on)} – {fmtDate(c.ends_on)}
                      </p>
                      {c.demo_day && <p className="small muted" style={{ margin: ".3rem 0 0" }}>Demo day {fmtDate(c.demo_day)}</p>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
