import SubmitButton from "@/components/SubmitButton";
import { getViewer } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase/server";
import { RETENTION_MONTHS } from "@/lib/content";
import { fmtDate } from "@/lib/data";
import { addStaff, purgeApplications, removeStaff } from "../actions";

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  unknown: "No Upepo account uses that email yet. Ask them to sign in to Kiota (or Upepo Labs) once, then add them again.",
  staff: "That person couldn't be added. Try again.",
  self: "You can't remove yourself. Ask another staff member to do it.",
  purge: "Old applications couldn't be deleted. Try again.",
};

const SAVED: Record<string, string> = {
  staff: "Staff member added. They see the Review link next time they load a page.",
  removed: "Staff member removed.",
};

type StaffRow = { user_id: string; email: string; added_at: string };

export default async function ReviewStaff({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; purged?: string }> }) {
  const sp = await searchParams;
  const supabase = await getSupabase();
  const viewer = await getViewer();
  if (!supabase || !viewer) return null;
  const [{ data: staffData }, { data: expired }] = await Promise.all([
    supabase.rpc("kiota_list_staff"),
    supabase.rpc("kiota_expired_applications", { p_months: RETENTION_MONTHS }),
  ]);
  const staff = (staffData as StaffRow[] | null) ?? [];
  const expiredCount = Number(expired ?? 0);

  return (
    <>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Team and data</h1>
      {sp.error && ERRORS[sp.error] && <div className="notice notice-danger" role="alert"><p>{ERRORS[sp.error]}</p></div>}
      {sp.saved && SAVED[sp.saved] && <div className="notice notice-success" role="status"><p>{SAVED[sp.saved]}</p></div>}
      {sp.purged !== undefined && (
        <div className="notice notice-success" role="status"><p>Deleted {sp.purged} old application{sp.purged === "1" ? "" : "s"}.</p></div>
      )}

      <h2 style={{ fontSize: "1.3rem" }}>Kiota staff</h2>
      <p className="muted">Staff can read every application, score and decide, and manage cohorts, mentors and ventures. Add only people on the Kiota review team.</p>
      <div className="table-wrap" style={{ marginBottom: "1rem" }}>
        <table>
          <caption className="sr-only">Kiota staff</caption>
          <thead><tr><th scope="col">Email</th><th scope="col">Added</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.user_id}>
                <td>{s.email}{s.user_id === viewer.id && <span className="muted small"> (you)</span>}</td>
                <td style={{ whiteSpace: "nowrap" }}>{fmtDate(s.added_at)}</td>
                <td>
                  {s.user_id !== viewer.id && (
                    <form action={removeStaff}>
                      <input type="hidden" name="user_id" value={s.user_id} />
                      <SubmitButton className="btn btn-danger btn-small" pendingText="Removing…" confirm={`Remove ${s.email} from Kiota staff?`}>Remove</SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={addStaff} className="card form" style={{ maxWidth: "36rem" }}>
        <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Add a staff member</h3>
        <div className="field">
          <label htmlFor="staff-email">Their Upepo account email</label>
          <input id="staff-email" name="email" type="email" required maxLength={200} autoComplete="off" />
          <p className="small muted" style={{ margin: ".3rem 0 0" }}>They need to have signed in to Kiota or Upepo Labs once.</p>
        </div>
        <div><SubmitButton pendingText="Adding…">Add to staff</SubmitButton></div>
      </form>

      <h2 style={{ fontSize: "1.3rem", marginTop: "2.5rem" }}>Data retention</h2>
      <p className="muted">
        Declined and withdrawn applications are kept for {RETENTION_MONTHS} months after the decision, then deleted with
        their review scores and notes. Accepted applications stay with their venture. The privacy page tells applicants this.
      </p>
      <div className="card" style={{ maxWidth: "36rem" }}>
        {expiredCount === 0 ? (
          <p style={{ margin: 0 }}>No applications are past the retention period.</p>
        ) : (
          <form action={purgeApplications} className="form">
            <p style={{ margin: 0 }}><strong>{expiredCount}</strong> application{expiredCount === 1 ? " is" : "s are"} past the retention period.</p>
            <div>
              <SubmitButton className="btn btn-danger" pendingText="Deleting…" confirm={`Delete ${expiredCount} old application(s) for good? This can't be undone.`}>
                Delete them now
              </SubmitButton>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
