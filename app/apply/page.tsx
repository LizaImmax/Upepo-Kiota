import type { Metadata } from "next";
import Link from "next/link";
import ApplyForm from "./ApplyForm";
import NotConfigured from "@/components/NotConfigured";
import { getViewer } from "@/lib/auth";
import { isConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase/server";
import { openCohorts, type Application } from "@/lib/data";
import type { ApplicationInput } from "@/lib/validate";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to Upepo Kiota. Applying is free and takes about 15 minutes.",
};

export default async function Apply({ searchParams }: { searchParams: Promise<{ cohort?: string; edit?: string }> }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  const cohorts = await openCohorts();

  let initial: Partial<ApplicationInput> = {};
  let editId: string | undefined;
  let editBlocked = false;

  if (viewer && sp.edit) {
    const supabase = await getSupabase();
    const { data } = await supabase!.from("kiota_applications").select("*").eq("id", sp.edit).maybeSingle();
    const app = data as Application | null;
    if (app && app.status === "submitted") {
      editId = app.id;
      initial = app;
    } else {
      editBlocked = true;
    }
  } else if (viewer) {
    const preselect = cohorts.find((c) => c.slug === sp.cohort);
    initial = { contact_email: viewer.email, cohort_id: preselect?.id ?? null };
  }

  const nextPath = `/apply${sp.cohort ? `?cohort=${encodeURIComponent(sp.cohort)}` : ""}`;

  return (
    <section className="page-head">
      <div className="container">
        <div className="reading">
          <span className="eyebrow">{editId ? "Edit application" : "Apply"}</span>
          <h1>{editId ? "Edit your application" : "Tell us about your idea"}</h1>
          <p className="muted">
            Applying is free and takes about 15 minutes. Every application is read by the Kiota team. You can edit it until
            we start reviewing, and follow its status in your workspace.
          </p>
        </div>

        {!isConfigured ? (
          <NotConfigured what="Applying online" />
        ) : !viewer ? (
          <div className="card reading" style={{ marginTop: "1rem" }}>
            <h2 style={{ fontSize: "1.2rem" }}>First, sign in</h2>
            <p className="muted">
              Sign in with your email so you can come back to your application, see its status and, if you&rsquo;re accepted,
              use your founder workspace. Already have an Upepo Labs account? Use the same email.
            </p>
            <Link className="btn btn-primary" href={`/signin?next=${encodeURIComponent(nextPath)}`}>Sign in to apply</Link>
          </div>
        ) : editBlocked ? (
          <div className="notice notice-warning" role="status">
            <p>This application can no longer be edited, usually because review has started. <Link href="/workspace">Back to your workspace</Link></p>
          </div>
        ) : (
          <div style={{ marginTop: "1.5rem" }}>
            <ApplyForm initial={initial} cohorts={cohorts.map((c) => ({ id: c.id, name: c.name }))} editId={editId} />
          </div>
        )}
      </div>
    </section>
  );
}
