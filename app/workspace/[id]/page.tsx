import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubmitButton from "@/components/SubmitButton";
import { requireViewer } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase/server";
import { STAGES, STAGE_LABEL } from "@/lib/content";
import { fmtDate, fmtDateTime, type Venture } from "@/lib/data";
import { addMilestone, addSession, deleteMilestone, deleteSession, toggleMilestone } from "../actions";
import { setVentureStage } from "@/app/review/actions";

export const metadata: Metadata = { title: "Venture workspace", robots: { index: false } };

type Milestone = { id: string; title: string; stage: Venture["stage"]; due_on: string | null; done_at: string | null };
type Session = { id: string; mentor_name: string; scheduled_at: string; topic: string; notes: string };

const ERRORS: Record<string, string> = {
  milestone: "Give the milestone a title (2–200 characters) and a stage.",
  session: "Add the mentor's name and a date and time for the session.",
  stage: "Only Kiota staff can change the stage.",
};

const ORDER: Venture["stage"][] = ["explore", "build", "validate", "launch", "graduated"];

export default async function VenturePage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const viewer = await requireViewer(`/workspace/${id}`);
  const supabase = (await getSupabase())!;

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: v } = await supabase.from("kiota_ventures").select("*").eq("id", id).maybeSingle();
  const venture = v as Venture | null;
  if (!venture) notFound();

  const [{ data: ms }, { data: ss }] = await Promise.all([
    supabase.from("kiota_milestones").select("id, title, stage, due_on, done_at").eq("venture_id", id)
      .order("due_on", { ascending: true, nullsFirst: false }).order("created_at"),
    supabase.from("kiota_sessions").select("id, mentor_name, scheduled_at, topic, notes").eq("venture_id", id).order("scheduled_at"),
  ]);
  const milestones = (ms as Milestone[] | null) ?? [];
  const sessions = (ss as Session[] | null) ?? [];
  const reached = ORDER.indexOf(venture.stage);
  const done = milestones.filter((m) => m.done_at).length;
  const now = Date.now();
  const upcoming = sessions.filter((s) => new Date(s.scheduled_at).getTime() >= now);
  const past = sessions.filter((s) => new Date(s.scheduled_at).getTime() < now).reverse();

  return (
    <section className="page-head">
      <div className="container">
        <p className="small"><Link href={viewer.isStaff && venture.user_id !== viewer.id ? "/review/ventures" : "/workspace"}>← Back</Link></p>
        <div className="dash-head">
          <div>
            <span className="eyebrow">Venture workspace</span>
            <h1>{venture.name}</h1>
          </div>
          <span className={`badge badge-${venture.stage}`}>{STAGE_LABEL[venture.stage]}</span>
        </div>

        {sp.error && ERRORS[sp.error] && <div className="notice notice-danger" role="alert"><p>{ERRORS[sp.error]}</p></div>}

        <ol className="progress" aria-label="Programme stage">
          {ORDER.map((s, i) => (
            <li key={s} className={i <= reached ? "reached" : undefined} aria-current={i === reached ? "step" : undefined}>{STAGE_LABEL[s]}</li>
          ))}
        </ol>

        {viewer.isStaff && (
          <form action={setVentureStage} className="actions" style={{ marginTop: "1rem" }}>
            <input type="hidden" name="id" value={venture.id} />
            <label htmlFor="stage-select" className="small" style={{ fontWeight: 600 }}>Move to stage (staff)</label>
            <select id="stage-select" name="stage" defaultValue={venture.stage} style={{ width: "auto" }}>
              {ORDER.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </select>
            <SubmitButton className="btn btn-ghost btn-small">Update stage</SubmitButton>
          </form>
        )}

        <div className="kpis" style={{ marginTop: "1.5rem" }}>
          <div className="kpi"><strong>{done} / {milestones.length}</strong><span>Milestones done</span></div>
          <div className="kpi"><strong>{upcoming.length}</strong><span>Upcoming mentor sessions</span></div>
          <div className="kpi"><strong>{past.length}</strong><span>Past sessions</span></div>
        </div>

        <div className="two-col">
          <div>
            <h2 style={{ fontSize: "1.3rem" }}>Milestones</h2>
            {milestones.length === 0 ? (
              <div className="empty"><p style={{ margin: 0 }}>No milestones yet. Start with the outcomes for your current stage.</p></div>
            ) : (
              <ul className="list">
                {milestones.map((m) => (
                  <li className={`item${m.done_at ? " done" : ""}`} key={m.id}>
                    <div className="item-main">
                      <h3>{m.title}</h3>
                      <div className="item-meta">
                        <span>{STAGE_LABEL[m.stage]}</span>
                        {m.due_on && <span>Due {fmtDate(m.due_on)}</span>}
                        {m.done_at && <span>Done {fmtDate(m.done_at)}</span>}
                      </div>
                    </div>
                    <div className="actions">
                      <form action={toggleMilestone}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="venture_id" value={venture.id} />
                        <input type="hidden" name="done" value={m.done_at ? "0" : "1"} />
                        <SubmitButton className="btn btn-ghost btn-small" pendingText="…">{m.done_at ? "Reopen" : "Mark done"}</SubmitButton>
                      </form>
                      <form action={deleteMilestone}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="venture_id" value={venture.id} />
                        <SubmitButton className="btn btn-danger btn-small" pendingText="…" confirm="Delete this milestone?">Delete</SubmitButton>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h2 style={{ fontSize: "1.3rem", marginTop: "2rem" }}>Mentor sessions</h2>
            {sessions.length === 0 ? (
              <div className="empty"><p style={{ margin: 0 }}>No sessions yet. Add one when you book time with your mentor.</p></div>
            ) : (
              <ul className="list">
                {[...upcoming, ...past].map((s) => (
                  <li className="item" key={s.id}>
                    <div className="item-main">
                      <h3>{s.topic || "Mentor session"}</h3>
                      <div className="item-meta">
                        <span>with {s.mentor_name}</span>
                        <span>{fmtDateTime(s.scheduled_at)}</span>
                        {new Date(s.scheduled_at).getTime() < now && <span>Past</span>}
                      </div>
                      {s.notes && <p className="small" style={{ margin: ".5rem 0 0", whiteSpace: "pre-wrap" }}>{s.notes}</p>}
                    </div>
                    <form action={deleteSession}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="venture_id" value={venture.id} />
                      <SubmitButton className="btn btn-danger btn-small" pendingText="…" confirm="Delete this session?">Delete</SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid">
            <form action={addMilestone} className="card form" aria-labelledby="add-ms">
              <h2 id="add-ms" style={{ fontSize: "1.1rem", margin: 0 }}>Add a milestone</h2>
              <input type="hidden" name="venture_id" value={venture.id} />
              <div className="field">
                <label htmlFor="ms-title">What will be done?</label>
                <input id="ms-title" name="title" type="text" required minLength={2} maxLength={200} />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="ms-stage">Stage</label>
                  <select id="ms-stage" name="stage" defaultValue={venture.stage === "graduated" ? "launch" : venture.stage}>
                    {STAGES.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ms-due">Due <span className="muted">(optional)</span></label>
                  <input id="ms-due" name="due_on" type="date" />
                </div>
              </div>
              <div><SubmitButton pendingText="Adding…">Add milestone</SubmitButton></div>
            </form>

            <form action={addSession} className="card form" aria-labelledby="add-s">
              <h2 id="add-s" style={{ fontSize: "1.1rem", margin: 0 }}>Log a mentor session</h2>
              <input type="hidden" name="venture_id" value={venture.id} />
              <div className="field">
                <label htmlFor="s-mentor">Mentor</label>
                <input id="s-mentor" name="mentor_name" type="text" required minLength={2} maxLength={100} />
              </div>
              <div className="field">
                <label htmlFor="s-when">Date and time (Nairobi time)</label>
                <input id="s-when" name="scheduled_at" type="datetime-local" required />
              </div>
              <div className="field">
                <label htmlFor="s-topic">Topic <span className="muted">(optional)</span></label>
                <input id="s-topic" name="topic" type="text" maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor="s-notes">Notes <span className="muted">(optional)</span></label>
                <textarea id="s-notes" name="notes" rows={3} maxLength={4000} />
              </div>
              <div><SubmitButton pendingText="Saving…">Save session</SubmitButton></div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
