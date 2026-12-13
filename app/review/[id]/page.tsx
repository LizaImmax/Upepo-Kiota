import Link from "next/link";
import { notFound } from "next/navigation";
import SubmitButton from "@/components/SubmitButton";
import { getViewer } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase/server";
import { APP_STATUS_LABEL, PROJECT_STAGES, TEAM_SIZES } from "@/lib/content";
import { fmtDate, fmtDateTime, type Application } from "@/lib/data";
import { decide, saveReview } from "../actions";

type Review = { reviewer_id: string; problem_score: number; works_score: number; learning_score: number; note: string; updated_at: string };

const CRITERIA = [
  { key: "problem_score", label: "A real problem", hint: "Is it a real problem for real people, and do they show evidence?" },
  { key: "works_score", label: "Something that works", hint: "Is there something people can try, or a clear plan to build it?" },
  { key: "learning_score", label: "Ready to learn", hint: "Have they tested, been wrong and changed course?" },
] as const;

const NOTICES: Record<string, [string, string]> = {
  "saved=score": ["success", "Your scores are saved."],
  "saved=decision": ["success", "Status updated."],
  "error=score": ["danger", "Score each criterion from 1 to 5. Notes can be up to 2,000 characters."],
  "error=decision": ["danger", "That status change didn't go through. Withdrawn applications can't be changed, and notes can be up to 2,000 characters."],
};

export default async function ReviewApplication({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getSupabase();
  if (!supabase) return null;
  const viewer = (await getViewer())!;

  const [{ data: a }, { data: rs }, { data: v }] = await Promise.all([
    supabase.from("kiota_applications").select("*, kiota_cohorts(name, slug)").eq("id", id).maybeSingle(),
    supabase.from("kiota_reviews").select("reviewer_id, problem_score, works_score, learning_score, note, updated_at").eq("application_id", id),
    supabase.from("kiota_ventures").select("id").eq("application_id", id).maybeSingle(),
  ]);
  const app = a as (Application & { kiota_cohorts: { name: string; slug: string } | null }) | null;
  if (!app) notFound();
  const reviews = (rs as Review[] | null) ?? [];
  const mine = reviews.find((r) => r.reviewer_id === viewer.id);
  const others = reviews.filter((r) => r.reviewer_id !== viewer.id);
  const venture = v as { id: string } | null;
  const notice = sp.saved ? NOTICES[`saved=${sp.saved}`] : sp.error ? NOTICES[`error=${sp.error}`] : undefined;
  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.problem_score + r.works_score + r.learning_score, 0) / (reviews.length * 3)).toFixed(1)
    : null;
  const stageLabel = PROJECT_STAGES.find((s) => s.value === app.stage)?.label ?? app.stage;
  const teamLabel = TEAM_SIZES.find((s) => s.value === app.team_size)?.label ?? app.team_size;
  const links = app.links.split(/\s+/).filter((l) => /^https?:\/\/\S+$/.test(l));
  const locked = app.status === "withdrawn";

  return (
    <>
      <p className="small"><Link href="/review">← All applications</Link></p>
      <div className="dash-head">
        <div>
          <h1>{app.project_name}</h1>
          <p className="muted" style={{ margin: ".3rem 0 0" }}>{app.one_liner}</p>
        </div>
        <span className={`badge badge-${app.status}`}>{APP_STATUS_LABEL[app.status]}</span>
      </div>
      {notice && <div className={`notice notice-${notice[0]}`} role="status"><p>{notice[1]}</p></div>}

      <div className="two-col">
        <div className="card">
          <dl className="answers">
            <div><dt>Applicant</dt><dd>{app.contact_name} · <a href={`mailto:${app.contact_email}`}>{app.contact_email}</a></dd></div>
            <div><dt>Cohort</dt><dd>{app.kiota_cohorts?.name ?? "Next cohort that fits"}</dd></div>
            <div><dt>Stage</dt><dd>{stageLabel} · Team: {teamLabel}</dd></div>
            <div><dt>The problem and who has it</dt><dd>{app.problem}</dd></div>
            <div><dt>Evidence it&apos;s real</dt><dd>{app.evidence}</dd></div>
            <div><dt>What they learned or changed</dt><dd>{app.learning}</dd></div>
            {links.length > 0 && (
              <div><dt>Links</dt><dd>{links.map((l) => <div key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow">{l}</a></div>)}</dd></div>
            )}
            {app.origin && <div><dt>How they heard about Kiota</dt><dd>{app.origin}</dd></div>}
            <div><dt>Sent</dt><dd>{fmtDateTime(app.created_at)}{app.updated_at !== app.created_at ? ` · edited ${fmtDateTime(app.updated_at)}` : ""}</dd></div>
          </dl>
        </div>

        <div style={{ display: "grid", gap: "1.25rem" }}>
          <form className="form card" action={saveReview}>
            <input type="hidden" name="application_id" value={app.id} />
            <h2 style={{ fontSize: "1.15rem", margin: 0 }}>Your scores</h2>
            {CRITERIA.map((c) => (
              <fieldset key={c.key} style={{ padding: ".8rem 1rem" }}>
                <legend>{c.label}</legend>
                <p className="hint small muted" style={{ margin: 0 }}>{c.hint}</p>
                <div className="radio-row">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n}><input type="radio" name={c.key} value={n} required defaultChecked={mine?.[c.key] === n} /> {n}</label>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="field">
              <label htmlFor="note">Notes for the team</label>
              <textarea id="note" name="note" maxLength={2000} defaultValue={mine?.note ?? ""} style={{ minHeight: 90 }} />
            </div>
            <div><SubmitButton>{mine ? "Update scores" : "Save scores"}</SubmitButton></div>
          </form>

          <form className="form card" action={decide}>
            <input type="hidden" name="application_id" value={app.id} />
            <h2 style={{ fontSize: "1.15rem", margin: 0 }}>Decision</h2>
            {locked ? (
              <p className="muted" style={{ margin: 0 }}>The applicant withdrew this application, so it can&apos;t be changed.</p>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="status">Status</label>
                  <select id="status" name="status" defaultValue={app.status === "submitted" ? "reviewing" : app.status}>
                    <option value="reviewing">Being reviewed</option>
                    <option value="shortlisted">Shortlisted (invite to a call)</option>
                    <option value="accepted">Accepted</option>
                    <option value="declined">Not this time</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="decision_note">Note to the applicant</label>
                  <p className="hint">They see this in their workspace. Be kind and specific, especially when declining.</p>
                  <textarea id="decision_note" name="decision_note" maxLength={2000} defaultValue={app.decision_note} style={{ minHeight: 90 }} />
                </div>
                <label className="check"><input type="checkbox" name="notify" defaultChecked /> <span>Email the applicant when shortlisted, accepted or declined</span></label>
                <div><SubmitButton confirm="Save this status? The applicant will see it in their workspace.">Save status</SubmitButton></div>
                {app.decided_at && <p className="small muted" style={{ margin: 0 }}>Last decision {fmtDate(app.decided_at)}.</p>}
              </>
            )}
            {venture && <p style={{ margin: 0 }}><Link href={`/workspace/${venture.id}`}>Open the venture workspace →</Link></p>}
          </form>

          <div className="card">
            <h2 style={{ fontSize: "1.15rem", marginTop: 0 }}>Team scores {avg && <span className="muted small">· average {avg} / 5</span>}</h2>
            {others.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No one else has scored this yet.</p>
            ) : (
              <ul className="list">
                {others.map((r) => (
                  <li className="item" key={r.reviewer_id}>
                    <div className="item-main">
                      <div className="item-meta"><span>Problem {r.problem_score}</span><span>Works {r.works_score}</span><span>Learning {r.learning_score}</span><span>{fmtDate(r.updated_at)}</span></div>
                      {r.note && <p style={{ margin: ".4rem 0 0", whiteSpace: "pre-wrap" }}>{r.note}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
