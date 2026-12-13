import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import { fmtDate, listCohorts, type Cohort } from "@/lib/data";
import { saveCohort } from "../actions";

const ERRORS: Record<string, string> = {
  cohort: "Check the cohort: a name (2–80 characters), a slug of lowercase letters, numbers and dashes, and a summary up to 1,000 characters.",
  slug: "Another cohort already uses that slug. Pick a different one.",
};

function CohortForm({ c }: { c?: Cohort }) {
  return (
    <form className="form" action={saveCohort} style={{ maxWidth: "none" }}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="field-row">
        <div className="field"><label htmlFor={`name-${c?.id ?? "new"}`}>Name</label>
          <input id={`name-${c?.id ?? "new"}`} type="text" name="name" required minLength={2} maxLength={80} defaultValue={c?.name} placeholder="Kiota Cohort 1" /></div>
        <div className="field"><label htmlFor={`slug-${c?.id ?? "new"}`}>Slug (web address)</label>
          <input id={`slug-${c?.id ?? "new"}`} type="text" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={60} defaultValue={c?.slug} placeholder="cohort-1" /></div>
        <div className="field"><label htmlFor={`status-${c?.id ?? "new"}`}>Status</label>
          <select id={`status-${c?.id ?? "new"}`} name="status" defaultValue={c?.status ?? "planned"}>
            <option value="planned">Planned</option><option value="open">Open for applications</option>
            <option value="running">Running</option><option value="completed">Completed</option>
          </select></div>
        <div className="field"><label htmlFor={`seats-${c?.id ?? "new"}`}>Seats</label>
          <input id={`seats-${c?.id ?? "new"}`} type="number" name="seats" min={1} max={500} defaultValue={c?.seats ?? ""} /></div>
      </div>
      <div className="field"><label htmlFor={`summary-${c?.id ?? "new"}`}>Summary</label>
        <textarea id={`summary-${c?.id ?? "new"}`} name="summary" maxLength={1000} defaultValue={c?.summary} style={{ minHeight: 80 }} /></div>
      <div className="field-row">
        {([["applications_open", "Applications open"], ["applications_close", "Applications close"], ["starts_on", "Starts"], ["ends_on", "Ends"]] as const).map(([k, l]) => (
          <div className="field" key={k}><label htmlFor={`${k}-${c?.id ?? "new"}`}>{l}</label>
            <input id={`${k}-${c?.id ?? "new"}`} type="date" name={k} defaultValue={c?.[k] ?? ""} /></div>
        ))}
      </div>
      <div className="field-row">
        <div className="field"><label htmlFor={`demo_day-${c?.id ?? "new"}`}>Demo day</label>
          <input id={`demo_day-${c?.id ?? "new"}`} type="date" name="demo_day" defaultValue={c?.demo_day ?? ""} /></div>
        <div className="field" style={{ flex: 3 }}><label htmlFor={`demo_details-${c?.id ?? "new"}`}>Demo day details (place, time, how to attend)</label>
          <input id={`demo_details-${c?.id ?? "new"}`} type="text" name="demo_day_details" maxLength={1000} defaultValue={c?.demo_day_details ?? ""} /></div>
      </div>
      <label className="check"><input type="checkbox" name="published" defaultChecked={c?.published ?? false} /> <span>Show on the public site. People can only apply when it is shown and the status is &ldquo;Open for applications&rdquo;.</span></label>
      <div><SubmitButton>{c ? "Save cohort" : "Add cohort"}</SubmitButton></div>
    </form>
  );
}

export default async function ReviewCohorts({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; edit?: string }> }) {
  const sp = await searchParams;
  const cohorts = await listCohorts();
  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Cohorts</h1>
      {sp.error && ERRORS[sp.error] && <div className="notice notice-danger" role="alert"><p>{ERRORS[sp.error]}</p></div>}
      {sp.saved && <div className="notice notice-success" role="status"><p>Cohort saved.</p></div>}
      {cohorts.length === 0 && <div className="empty" style={{ marginBottom: "1.5rem" }}><p style={{ margin: 0 }}>No cohorts yet. Add the first one below.</p></div>}
      <div style={{ display: "grid", gap: "1rem", marginBottom: "2rem" }}>
        {cohorts.map((c) => (
          <details className="card" key={c.id} open={sp.edit === c.id}>
            <summary style={{ cursor: "pointer", display: "flex", flexWrap: "wrap", gap: ".6rem", alignItems: "center" }}>
              <strong>{c.name}</strong>
              <span className={`badge badge-${c.status}`}>{c.status}</span>
              {!c.published && <span className="badge">Hidden</span>}
              <span className="small muted">Starts {fmtDate(c.starts_on)}</span>
              {c.published && <Link className="small" href={`/cohorts/${c.slug}`}>View public page</Link>}
            </summary>
            <div style={{ marginTop: "1rem" }}><CohortForm c={c} /></div>
          </details>
        ))}
      </div>
      <div className="card">
        <h2 style={{ fontSize: "1.2rem", marginTop: 0 }}>Add a cohort</h2>
        <CohortForm />
      </div>
    </>
  );
}
