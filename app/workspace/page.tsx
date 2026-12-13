import type { Metadata } from "next";
import Link from "next/link";
import NotConfigured from "@/components/NotConfigured";
import SubmitButton from "@/components/SubmitButton";
import { requireViewer } from "@/lib/auth";
import { isConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase/server";
import { AGREEMENT_VERSION, APP_STATUS_LABEL, STAGE_LABEL } from "@/lib/content";
import { fmtDate, type Application, type Venture } from "@/lib/data";
import { withdrawApplication } from "./actions";
import { signOut } from "@/app/signin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Workspace", robots: { index: false } };

const NEXT_STEP: Record<Application["status"], string> = {
  submitted: "Waiting for review. You can still edit it.",
  reviewing: "The Kiota team is reading your application.",
  shortlisted: "You're on the shortlist. We may contact you to talk it through.",
  accepted: "Accepted. Your founder workspace is below.",
  declined: "Not this time. You're welcome to apply again with new progress.",
  withdrawn: "You withdrew this application.",
};

const ERRORS: Record<string, string> = {
  withdraw: "That application can no longer be withdrawn.",
  missing: "We couldn't find that item.",
};

export default async function Workspace({ searchParams }: { searchParams: Promise<{ applied?: string; saved?: string; error?: string }> }) {
  if (!isConfigured) {
    return <section className="page-head"><div className="container"><h1>Workspace</h1><NotConfigured what="The workspace" /></div></section>;
  }
  const viewer = await requireViewer("/workspace");
  const sp = await searchParams;
  const supabase = (await getSupabase())!;

  const [{ data: apps }, { data: ventures }] = await Promise.all([
    supabase.from("kiota_applications").select("*").eq("user_id", viewer.id).order("created_at", { ascending: false }),
    supabase.from("kiota_ventures").select("*").eq("user_id", viewer.id).order("created_at", { ascending: false }),
  ]);
  const applications = (apps as Application[] | null) ?? [];
  const myVentures = (ventures as Venture[] | null) ?? [];

  return (
    <section className="page-head">
      <div className="container">
        <div className="dash-head">
          <div>
            <span className="eyebrow">Workspace</span>
            <h1>Your Kiota workspace</h1>
            <p className="muted small" style={{ margin: ".3rem 0 0" }}>Signed in as {viewer.email}</p>
          </div>
          <div className="actions">
            <Link className="btn btn-primary" href="/apply">New application</Link>
            <form action={signOut}><SubmitButton className="btn btn-ghost" pendingText="Signing out…">Sign out</SubmitButton></form>
          </div>
        </div>

        {sp.applied && (
          <div className="notice notice-success" role="status">
            <p><strong>Application sent.</strong> The Kiota team will read it. Follow its status here.</p>
          </div>
        )}
        {sp.saved && <div className="notice notice-success" role="status"><p>Your changes are saved.</p></div>}
        {sp.error && ERRORS[sp.error] && <div className="notice notice-danger" role="alert"><p>{ERRORS[sp.error]}</p></div>}

        {myVentures.length > 0 && (
          <>
            <h2 style={{ fontSize: "1.3rem", marginTop: "1rem" }}>Your ventures</h2>
            <div className="grid grid-2" style={{ marginBottom: "2rem" }}>
              {myVentures.map((v) => (
                <Link className="card card-link" key={v.id} href={`/workspace/${v.id}`}>
                  <span className={`badge badge-${v.stage}`}>{STAGE_LABEL[v.stage]}</span>
                  <h3 style={{ marginTop: ".6rem" }}>{v.name}</h3>
                  {v.agreement_version !== AGREEMENT_VERSION && (
                    <p className="small" style={{ margin: "0 0 .3rem", color: "var(--warning)" }}>Please accept the participant agreement</p>
                  )}
                  <p className="muted small" style={{ margin: 0 }}>Open milestones and mentor sessions →</p>
                </Link>
              ))}
            </div>
          </>
        )}

        <h2 style={{ fontSize: "1.3rem" }}>Your applications</h2>
        {applications.length === 0 ? (
          <div className="empty">
            <p style={{ marginBottom: ".75rem" }}>You haven&rsquo;t applied yet.</p>
            <Link className="btn btn-primary" href="/apply">Start an application</Link>
          </div>
        ) : (
          <ul className="list">
            {applications.map((a) => (
              <li className="item" key={a.id}>
                <div className="item-main">
                  <h3>{a.project_name}</h3>
                  <div className="item-meta">
                    <span>Sent {fmtDate(a.created_at)}</span>
                    <span>{NEXT_STEP[a.status]}</span>
                  </div>
                  {a.decision_note && (
                    <div className="notice" style={{ margin: ".7rem 0 0" }}>
                      <p style={{ whiteSpace: "pre-wrap" }}><strong>Note from the Kiota team:</strong> {a.decision_note}</p>
                    </div>
                  )}
                </div>
                <div className="actions">
                  <span className={`badge badge-${a.status}`}>{APP_STATUS_LABEL[a.status]}</span>
                  {a.status === "submitted" && <Link className="btn btn-ghost btn-small" href={`/apply?edit=${a.id}`}>Edit</Link>}
                  {["submitted", "reviewing", "shortlisted"].includes(a.status) && (
                    <form action={withdrawApplication}>
                      <input type="hidden" name="id" value={a.id} />
                      <SubmitButton className="btn btn-danger btn-small" pendingText="Withdrawing…" confirm="Withdraw this application? You can't undo this.">Withdraw</SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
