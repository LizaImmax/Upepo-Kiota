import SubmitButton from "@/components/SubmitButton";
import { listMentors, type Mentor } from "@/lib/data";
import { deleteMentor, saveMentor } from "../actions";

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
  const mentors = await listMentors();
  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Mentors</h1>
      {sp.error && <div className="notice notice-danger" role="alert"><p>Check the mentor: a name (2–80 characters), and a link that starts with https:// if you add one.</p></div>}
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
