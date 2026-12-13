import Link from "next/link";
import { getSupabase } from "@/lib/supabase/server";
import { fmtDate, listCohorts } from "@/lib/data";

type Row = {
  cohort_id: string | null; ventures: number; graduated: number; prototypes: number; launched: number;
  to_ventures: number; users_reached: number; funding_raised_kes: number;
};

const KES = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

export default async function ReviewOutcomes() {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const [{ data }, cohorts] = await Promise.all([supabase.rpc("kiota_outcomes"), listCohorts()]);
  const rows = ((data as Row[] | null) ?? []).map((r) => ({
    ...r,
    // Postgres bigints arrive as numbers or strings depending on size.
    ventures: Number(r.ventures), graduated: Number(r.graduated), prototypes: Number(r.prototypes),
    launched: Number(r.launched), to_ventures: Number(r.to_ventures),
    users_reached: Number(r.users_reached), funding_raised_kes: Number(r.funding_raised_kes),
  }));
  const byCohort = new Map(cohorts.map((c) => [c.id, c]));
  const total = rows.reduce(
    (t, r) => ({
      ventures: t.ventures + r.ventures, graduated: t.graduated + r.graduated, prototypes: t.prototypes + r.prototypes,
      launched: t.launched + r.launched, to_ventures: t.to_ventures + r.to_ventures,
      users_reached: t.users_reached + r.users_reached, funding_raised_kes: t.funding_raised_kes + r.funding_raised_kes,
    }),
    { ventures: 0, graduated: 0, prototypes: 0, launched: 0, to_ventures: 0, users_reached: 0, funding_raised_kes: 0 },
  );
  const sorted = [...rows].sort((a, b) => (byCohort.get(b.cohort_id ?? "")?.starts_on ?? "").localeCompare(byCohort.get(a.cohort_id ?? "")?.starts_on ?? ""));

  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Outcomes</h1>
      <p className="muted">
        Totals from what staff record on each venture (open a venture, then &ldquo;Outcomes and next step&rdquo;). Only
        share these publicly as totals, and only once they are checked.
      </p>
      <div className="kpis">
        <div className="kpi"><strong>{total.ventures}</strong><span>Ventures</span></div>
        <div className="kpi"><strong>{total.prototypes}</strong><span>Prototypes built</span></div>
        <div className="kpi"><strong>{total.launched}</strong><span>Launched</span></div>
        <div className="kpi"><strong>{total.graduated}</strong><span>Graduated</span></div>
        <div className="kpi"><strong>{total.to_ventures}</strong><span>Handed to Upepo Ventures</span></div>
        <div className="kpi"><strong>{KES.format(total.users_reached)}</strong><span>People using them</span></div>
        <div className="kpi"><strong>KES {KES.format(total.funding_raised_kes)}</strong><span>Funding raised</span></div>
      </div>
      {rows.length === 0 ? (
        <div className="empty"><p style={{ margin: 0 }}>No ventures yet. Outcomes appear once applications are accepted.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Outcomes by cohort</caption>
            <thead>
              <tr>
                <th scope="col">Cohort</th><th scope="col">Ventures</th><th scope="col">Prototypes</th><th scope="col">Launched</th>
                <th scope="col">Graduated</th><th scope="col">To Ventures</th><th scope="col">People using</th><th scope="col">Funding (KES)</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const c = r.cohort_id ? byCohort.get(r.cohort_id) : undefined;
                return (
                  <tr key={r.cohort_id ?? "none"}>
                    <td>{c ? <Link href={`/cohorts/${c.slug}`}>{c.name}</Link> : "No cohort"}{c?.demo_day && <span className="small muted"> · demo day {fmtDate(c.demo_day)}</span>}</td>
                    <td>{r.ventures}</td><td>{r.prototypes}</td><td>{r.launched}</td><td>{r.graduated}</td><td>{r.to_ventures}</td>
                    <td>{KES.format(r.users_reached)}</td><td>{KES.format(r.funding_raised_kes)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
