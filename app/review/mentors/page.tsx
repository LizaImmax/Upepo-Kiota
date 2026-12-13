import SubmitButton from "@/components/SubmitButton";
import { fmtDate, listMentors, type Mentor, type MentorApplication } from "@/lib/data";
import { getSupabase } from "@/lib/supabase/server";
import { MENTOR_AVAILABILITY } from "@/lib/content";
import { decideMentor, deleteMentor, saveMentor } from "../actions";

const AVAIL_LABEL = Object.fromEntries(MENTOR_AVAILABILITY.map((a) => [a.value, a.label]));

async function newSignUps(): Promise<MentorApplication[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase.from("kiota_mentor_applications").select("*").eq("status", "new").order("created_at");
  return (data as MentorApplication[] | null) ?? [];
}

function MentorForm({ m }: { m?: Mentor }) {
  const k = m?.id ?? "new";
  return (
    <form className="form" action={saveMentor} style={{ maxWidth: "none" }}>
      {m && <input type="hidden" name="id" value={m.id} />}
      <div className="field-row">
        <div className="field"><label htmlFor={`name-${k}`}>Name</label>
          <input id={`name-${k}`} type="text" name="name" required minLength={2} maxLength={80} defaultValue={m?.name} /></div>
        <div className="field"><label htmlFor={`role-${k}`}>Role</label>
          <input id={`role-${k}`} type="text" name="role" maxLength={120} defaultValue={m?.role} placeholder="Product lead, Nairobi" /></div>
        <div className="field"><label htmlFor={`order-${k}`}>Order on the page</label>
          <input id={`order-${k}`} type="number" name="sort_order" defaultValue={m?.sort_order ?? 0} /></div>
      </div>
      <div className="field"><label htmlFor={`focus-${k}`}>Helps with</label>
        <input id={`focus-${k}`} type="text" name="focus" maxLength={300} defaultValue={m?.focus} placeholder="User research, pricing, first sales" /></div>
      <div className="field"><label htmlFor={`link-${k}`}>Profile link (https)</label>
        <input id={`link-${k}`} type="url" name="link" pattern="https://.*" defaultValue={m?.link ?? ""} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={m?.active ?? true} /> <span>Show on the public Mentors page (only with their permission)</span></label>
      <div><SubmitButton>{m ? "Save mentor" : "Add mentor"}</SubmitButton></div>
    </form>
  );
}

export default async function ReviewMentors({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const [mentors, signUps] = await Promise.all([listMentors(), newSignUps()]);
  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Mentors</h1>
      {sp.error === "decide" && <div className="notice notice-danger" role="alert"><p>That sign-up couldn&rsquo;t be updated. Try again.</p></div>}
      <h2 style={{ fontSize: "1.3rem" }}>New mentor sign-ups</h2>
      {signUps.length === 0 ? (
        <div className="empty" style={{ marginBottom: "2rem" }}><p style={{ margin: 0 }}>No sign-ups waiting. People offer to mentor from the public Mentors page.</p></div>
      ) : (
        <ul className="list" style={{ marginBottom: "2rem" }}>
          {signUps.map((m) => (
            <li className="item" key={m.id}>
              <div className="item-main">
                <h3>{m.name}</h3>
                <div className="item-meta">
                  <span>{m.role}</span>
                  <span><a href={`mailto:${m.email}`}>{m.email}</a></span>
                  <span>{AVAIL_LABEL[m.availability]}</span>
                  <span>{m.list_publicly ? "May be listed publicly" : "Not to be listed publicly"}</span>
                  <span>Sent {fmtDate(m.created_at)}</span>
                </div>
                <p className="small" style={{ margin: ".5rem 0 0" }}><strong>Helps with:</strong> {m.focus}</p>
                <p className="small" style={{ margin: ".3rem 0 0", whiteSpace: "pre-wrap" }}>{m.experience}</p>
                {m.link && <a className="small" href={m.link} rel="noopener noreferrer">Profile →</a>}
              </div>
              <div className="actions">
                <form action={decideMentor}>
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="btn btn-primary btn-small" name="status" value="approved" pendingText="…">Add to roster</SubmitButton>
                </form>
                <form action={decideMentor}>
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="btn btn-ghost btn-small" name="status" value="declined" pendingText="…" confirm={`Decline ${m.name}'s offer?`}>Decline</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: "1.3rem" }}>Roster</h2>
      {sp.error === "mentor" && <div className="notice notice-danger" role="alert"><p>Check the mentor: a name (2–80 characters), and a link that starts with https:// if you add one.</p></div>}
      {sp.saved && <div className="notice notice-success" role="status"><p>Mentor saved.</p></div>}
      {mentors.length === 0 && <div className="empty" style={{ marginBottom: "1.5rem" }}><p style={{ margin: 0 }}>No mentors yet. Add people only once they have agreed to be listed.</p></div>}
      <div style={{ display: "grid", gap: "1rem", marginBottom: "2rem" }}>
        {mentors.map((m) => (
          <details className="card" key={m.id}>
            <summary style={{ cursor: "pointer", display: "flex", flexWrap: "wrap", gap: ".6rem", alignItems: "center" }}>
              <strong>{m.name}</strong>
              <span className="small muted">{m.role}</span>
              {!m.active && <span className="badge">Hidden</span>}
            </summary>
            <div style={{ marginTop: "1rem" }}>
              <MentorForm m={m} />
              <form action={deleteMentor} style={{ marginTop: ".8rem" }}>
                <input type="hidden" name="id" value={m.id} />
                <SubmitButton className="btn btn-danger btn-small" confirm={`Remove ${m.name}?`} pendingText="Removing…">Remove mentor</SubmitButton>
              </form>
            </div>
          </details>
        ))}
      </div>
      <div className="card">
        <h2 style={{ fontSize: "1.2rem", marginTop: 0 }}>Add a mentor</h2>
        <MentorForm />
      </div>
    </>
  );
}
