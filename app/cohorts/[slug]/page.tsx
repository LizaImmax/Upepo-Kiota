import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";
import { COHORT_FIELDS, fmtDate, type Cohort } from "@/lib/data";

async function load(slug: string): Promise<Cohort | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.from("kiota_cohorts").select(COHORT_FIELDS).eq("slug", slug).maybeSingle();
  return (data as Cohort | null) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const cohort = await load((await params).slug);
  return { title: cohort?.name ?? "Cohort" };
}

export default async function CohortPage({ params }: { params: Promise<{ slug: string }> }) {
  const cohort = await load((await params).slug);
  if (!cohort) notFound();

  const rows: [string, string][] = [
    ["Applications open", fmtDate(cohort.applications_open)],
    ["Applications close", fmtDate(cohort.applications_close)],
    ["Programme starts", fmtDate(cohort.starts_on)],
    ["Programme ends", fmtDate(cohort.ends_on)],
    ["Demo day", fmtDate(cohort.demo_day)],
  ];
  if (cohort.seats) rows.push(["Places", String(cohort.seats)]);

  return (
    <section className="page-head">
      <div className="container reading">
        <p className="small"><Link href="/cohorts">← All cohorts</Link></p>
        <span className={`badge badge-${cohort.status}`}>{cohort.status === "open" ? "Applications open" : cohort.status[0].toUpperCase() + cohort.status.slice(1)}</span>
        <h1 style={{ marginTop: ".7rem" }}>{cohort.name}</h1>
        {cohort.summary && <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{cohort.summary}</p>}
        <div className="table-wrap" style={{ margin: "1.5rem 0" }}>
          <table>
            <caption className="sr-only">Key dates</caption>
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {cohort.demo_day && (
          <div className="card" style={{ marginBottom: "1.5rem" }}>
            <h2 style={{ fontSize: "1.2rem", marginTop: 0 }}>Demo day: {fmtDate(cohort.demo_day)}</h2>
            <p style={{ margin: 0 }} className="muted">
              Founders who reach the Launch stage present what they built and what they learned. Projects that come out
              venture-ready can move on to Upepo Ventures and Upepo Studio.
            </p>
            {cohort.demo_day_details && <p style={{ margin: ".6rem 0 0", whiteSpace: "pre-wrap" }}>{cohort.demo_day_details}</p>}
          </div>
        )}
        {cohort.status === "open" ? (
          <Link className="btn btn-primary" href={`/apply?cohort=${cohort.slug}`}>Apply to {cohort.name}</Link>
        ) : (
          <Link className="btn btn-ghost" href="/apply">Apply for a future cohort</Link>
        )}
      </div>
    </section>
  );
}
