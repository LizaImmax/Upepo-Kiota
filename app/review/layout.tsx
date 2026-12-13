import type { Metadata } from "next";
import Link from "next/link";
import ReviewTabs from "./ReviewTabs";
import NotConfigured from "@/components/NotConfigured";
import { requireViewer } from "@/lib/auth";
import { isConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review", robots: { index: false } };

export default async function ReviewLayout({ children }: { children: React.ReactNode }) {
  if (!isConfigured) {
    return <section className="page-head"><div className="container"><h1>Review</h1><NotConfigured what="The review dashboard" /></div></section>;
  }
  const viewer = await requireViewer("/review");
  if (!viewer.isStaff) {
    return (
      <section className="page-head">
        <div className="container reading">
          <h1>Kiota staff only</h1>
          <p className="muted">This dashboard is for the Kiota review team. If you should have access, ask a Kiota admin to add you.</p>
          <Link className="btn btn-ghost" href="/workspace">Go to your workspace</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="page-head">
      <div className="container">
        <span className="eyebrow">Kiota staff</span>
        <ReviewTabs />
        {children}
      </div>
    </section>
  );
}
