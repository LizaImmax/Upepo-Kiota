import Link from "next/link";
import { getSupabase } from "@/lib/supabase/server";
import { NEXT_STEP_LABEL, STAGE_LABEL } from "@/lib/content";
import { fmtDate, listCohorts, type Venture } from "@/lib/data";

type Row = Venture & { kiota_milestones: { done_at: string | null }[] };

export default async function ReviewVentures() {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const [{ data }, cohorts] = await Promise.all([
    supabase.from("kiota_ventures").select("*, kiota_milestones(done_at)").order("created_at", { ascending: false }),
    listCohorts(),
  ]);
  const ventures = (data as Row[] | null) ?? [];
  const cohortName = new Map(cohorts.map((c) => [c.id, c.name]));
  const count = (s: Venture["stage"]) => ventures.filter((v) => v.stage === s).length;

  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Ventures</h1>
      <p className="muted">A venture is created when an application is accepted. Open one to change its stage, add milestones or log mentor sessions.</p>
      <div className="kpis">
        {(["explore", "build", "validate", "launch", "graduated"] as const).map((s) => (
          <div className="kpi" key={s}><strong>{count(s)}</strong><span>{STAGE_LABEL[s]}</span></div>
        ))}
      </div>
      {ventures.length === 0 ? (
        <div className="empty"><p style={{ margin: 0 }}>No ventures yet. Accept an application to start one.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Ventures</caption>
            <thead><tr><th scope="col">Venture</th><th scope="col">Cohort</th><th scope="col">Stage</th><th scope="col">Milestones</th><th scope="col">Next step</th><th scope="col">Agreement</th><th scope="col">Started</th></tr></thead>
            <tbody>
              {ventures.map((v) => {
                const done = v.kiota_milestones.filter((m) => m.done_at).length;
                return (
                  <tr key={v.id}>
                    <td><Link href={`/workspace/${v.id}`}>{v.name}</Link></td>
                    <td>{v.cohort_id ? cohortName.get(v.cohort_id) ?? "—" : "—"}</td>
                    <td><span className={`badge badge-${v.stage}`}>{STAGE_LABEL[v.stage]}</span></td>
                    <td>{done} of {v.kiota_milestones.length} done</td>
                    <td>{v.next_step ? NEXT_STEP_LABEL[v.next_step].split(" (")[0] : "—"}</td>
                    <td>{v.agreement_accepted_at ? "Accepted" : "Not yet"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(v.created_at)}</td>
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
