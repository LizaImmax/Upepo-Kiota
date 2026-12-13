import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-head">
      <div className="container reading">
        <span className="eyebrow">404</span>
        <h1>This page isn&rsquo;t in the nest.</h1>
        <p className="muted">The link may be old, or the page may have moved.</p>
        <div className="actions">
          <Link className="btn btn-primary" href="/">Go home</Link>
          <Link className="btn btn-ghost" href="/apply">Apply to Kiota</Link>
        </div>
      </div>
    </section>
  );
}
