import type { Metadata } from "next";
import Link from "next/link";
import { LOOK_FOR, STAGES } from "@/lib/content";
import { fmtDate, listCohorts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Programme",
  description: "How Upepo Kiota works: four stages from explore to launch, what each stage produces, and how applications are judged.",
};

export default async function Programme() {
  const cohorts = (await listCohorts()).filter((c) => c.published && (c.status === "open" || c.status === "planned"));

  return (
    <>
      <section className="page-head">
        <div className="container reading">
          <span className="eyebrow">Programme</span>
          <h1>How Kiota works</h1>
          <p className="muted">
            Each project moves through four stages with a mentor and a small cohort of peers. You track your milestones
            and mentor sessions in your Kiota workspace, and the cohort ends with a demo day.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="container">
          <ol className="stages">
            {STAGES.map((s, i) => (
              <li className="stage" key={s.key}>
                <span className="stage-num">{i + 1}</span>
                <h2 style={{ fontSize: "1.2rem", margin: ".1rem 0 .4rem" }}>{s.name}</h2>
                <p className="muted" style={{ margin: 0 }}>{s.summary}</p>
                <p style={{ margin: ".8rem 0 0", fontWeight: 600, fontSize: ".9rem" }}>By the end you have:</p>
                <ul>{s.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="dates">
        <div className="container grid grid-2">
          <div>
            <span className="eyebrow">Dates and cost</span>
            <h2 id="dates">Next cohorts</h2>
            {cohorts.length === 0 ? (
              <p className="muted">
                Cohort dates will be announced here. Applications are open all year; we&rsquo;ll match you to the next cohort.
              </p>
            ) : (
              <ul className="list">
                {cohorts.map((c) => (
                  <li className="item" key={c.id}>
                    <div className="item-main">
                      <h3><Link href={`/cohorts/${c.slug}`}>{c.name}</Link></h3>
                      <div className="item-meta">
                        <span>Starts {fmtDate(c.starts_on)}</span>
                        {c.applications_close && <span>Apply by {fmtDate(c.applications_close)}</span>}
                      </div>
                    </div>
                    <span className={`badge badge-${c.status}`}>{c.status === "open" ? "Applications open" : "Planned"}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card">
            <h3>What it costs</h3>
            <p className="muted">
              Applying is free. If your project is invited, we explain exactly what the programme involves before you
              decide anything. Kiota does not take equity in your project; any investment discussion happens later with
              Upepo Ventures, in writing and with legal advice.
            </p>
            <h3 style={{ marginTop: "1rem" }}>What we ask of you</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Regular progress on your milestones, honest updates (including what didn&rsquo;t work), and showing up to
              mentor sessions and demo day.
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="judged">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Selection</span>
            <h2 id="judged">How applications are judged</h2>
            <p className="muted">Every application is read by the Kiota team and scored from 1 to 5 on three questions.</p>
          </div>
          <div className="grid grid-3">
            {LOOK_FOR.map((l) => (
              <div className="card" key={l.title}>
                <h3>{l.title}</h3>
                <p className="muted">{l.body}</p>
              </div>
            ))}
          </div>
          <div className="actions" style={{ marginTop: "1.75rem" }}>
            <Link className="btn btn-primary" href="/apply">Apply to Kiota</Link>
            <Link className="btn btn-ghost" href="/faq">Read the FAQ</Link>
          </div>
        </div>
      </section>
    </>
  );
}
