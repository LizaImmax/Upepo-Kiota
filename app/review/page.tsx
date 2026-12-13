import Link from "next/link";
import { getSupabase } from "@/lib/supabase/server";
import { APP_STATUS_LABEL, PROJECT_STAGES } from "@/lib/content";
import { fmtDate, listCohorts, type Application } from "@/lib/data";

type Row = Pick<Application, "id" | "project_name" | "contact_name" | "stage" | "status" | "created_at" | "cohort_id">;
type Review = { application_id: string; problem_score: number; works_score: number; learning_score: number };

const FILTERS = ["active", "submitted", "reviewing", "shortlisted", "accepted", "declined", "withdrawn", "all"] as const;

export default async function ReviewList({ searchParams }: { searchParams: Promise<{ status?: string; cohort?: string }> }) {
  const sp = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(sp.status ?? "") ? sp.status! : "active";
  const supabase = await getSupabase();
  if (!supabase) return null;

  let q = supabase.from("kiota_applications")
    .select("id, project_name, contact_name, stage, status, created_at, cohort_id")
    .order("created_at", { ascending: false })
    .limit(500);
  if (filter === "active") q = q.in("status", ["submitted", "reviewing", "shortlisted"]);
  else if (filter !== "all") q = q.eq("status", filter);
  if (sp.cohort === "none") q = q.is("cohort_id", null);
  else if (sp.cohort && /^[0-9a-f-]{36}$/i.test(sp.cohort)) q = q.eq("cohort_id", sp.cohort);

  const [{ data: rows }, { data: counts }, { data: reviews }, cohorts] = await Promise.all([
    q,
    supabase.rpc("kiota_review_counts"),
    supabase.from("kiota_reviews").select("application_id, problem_score, works_score, learning_score"),
    listCohorts(),
  ]);
  const apps = (rows as Row[] | null) ?? [];
  const countMap = Object.fromEntries(((counts as { status: string; total: number }[] | null) ?? []).map((c) => [c.status, Number(c.total)]));
  const byApp = new Map<string, Review[]>();
  for (const r of (reviews as Review[] | null) ?? []) byApp.set(r.application_id, [...(byApp.get(r.application_id) ?? []), r]);
  const avg = (id: string) => {
    const rs = byApp.get(id);
    if (!rs?.length) return null;
    return (rs.reduce((s, r) => s + r.problem_score + r.works_score + r.learning_score, 0) / (rs.length * 3)).toFixed(1);
  };
  const cohortName = new Map(cohorts.map((c) => [c.id, c.name]));
  const stageLabel = new Map(PROJECT_STAGES.map((s) => [s.value, s.label]));
  const link = (status: string) => `/review?status=${status}${sp.cohort ? `&cohort=${sp.cohort}` : ""}`;

  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Applications</h1>
      <div className="kpis">
        {(["submitted", "reviewing", "shortlisted", "accepted", "declined"] as const).map((s) => (
          <div className="kpi" key={s}><strong>{countMap[s] ?? 0}</strong><span>{APP_STATUS_LABEL[s]}</span></div>
        ))}
      </div>

      <div className="actions" style={{ marginBottom: "1rem", justifyContent: "space-between" }}>
        <nav className="tabs" aria-label="Filter by status" style={{ margin: 0 }}>
          {FILTERS.map((f) => (
            <Link key={f} href={link(f)} aria-current={filter === f ? "page" : undefined}>
              {f === "active" ? "Needs attention" : f === "all" ? "All" : APP_STATUS_LABEL[f]}
            </Link>
          ))}
        </nav>
        <form className="actions" action="/review">
          <input type="hidden" name="status" value={filter} />
          <label htmlFor="cohort-filter" className="sr-only">Cohort</label>
          <select id="cohort-filter" name="cohort" defaultValue={sp.cohort ?? ""} style={{ width: "auto" }}>
            <option value="">All cohorts</option>
            <option value="none">No cohort chosen</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn btn-ghost btn-small" type="submit">Filter</button>
        </form>
      </div>

      {apps.length === 0 ? (
        <div className="empty"><p style={{ margin: 0 }}>No applications here.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Applications</caption>
            <thead>
              <tr><th scope="col">Project</th><th scope="col">Applicant</th><th scope="col">Stage</th><th scope="col">Cohort</th><th scope="col">Sent</th><th scope="col">Score</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {apps.map((a) => {
                const s = avg(a.id);
                return (
                  <tr key={a.id}>
                    <td><Link href={`/review/${a.id}`}>{a.project_name}</Link></td>
                    <td>{a.contact_name}</td>
                    <td>{stageLabel.get(a.stage) ?? a.stage}</td>
                    <td>{a.cohort_id ? cohortName.get(a.cohort_id) ?? "—" : "Next cohort"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(a.created_at)}</td>
                    <td>{s ? <span title={`${byApp.get(a.id)!.length} review(s)`}>{s} / 5</span> : <span className="muted">Not scored</span>}</td>
                    <td><span className={`badge badge-${a.status}`}>{APP_STATUS_LABEL[a.status]}</span></td>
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
