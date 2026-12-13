import Image from "next/image";
import Link from "next/link";
import { ECOSYSTEM, LOOK_FOR, OFFERS, STAGES, WHO } from "@/lib/content";
import { openCohorts, fmtDate } from "@/lib/data";

export default async function Home() {
  const open = await openCohorts();
  const next = open[0];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">Upepo Kiota · the incubator</span>
            <h1>
              A nest for ideas that could become <span className="accent">ventures</span>.
            </h1>
            <p className="lead">
              <em>Kiota</em> is Swahili for &ldquo;nest&rdquo;. It&rsquo;s where the Upepo ecosystem incubates promising
              technical work, taking a prototype, research project or lab build from a validated idea to a venture-ready project.
            </p>
            <div className="actions">
              <Link className="btn btn-primary" href="/apply">Apply to Kiota</Link>
              <Link className="btn btn-ghost" href="/programme">How it works</Link>
            </div>
            <p className="muted small" style={{ marginTop: "1rem" }}>
              {next
                ? <>Applications are open for <Link href={`/cohorts/${next.slug}`}>{next.name}</Link>{next.applications_close ? <> until {fmtDate(next.applications_close)}</> : null}.</>
                : <>Applications are open all year. We&rsquo;ll match you to the next cohort.</>}
            </p>
          </div>
          <div className="hero-emblem" aria-hidden="true">
            <Image src="/brand/kiota-emblem.png" alt="" width={256} height={256} priority />
          </div>
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="fits">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Where Kiota fits</span>
            <h2 id="fits">From experiment to venture.</h2>
            <p className="muted">
              Most experiments teach something and end there. Some turn out to solve a real problem for real people.
              Kiota is the step that helps that work grow up.
            </p>
          </div>
          <ol className="path">
            <li>
              <span className="step">Before</span>
              <h3>Learn and build</h3>
              <p>
                <a href={ECOSYSTEM.labs}>Upepo Labs</a> and <a href={ECOSYSTEM.teams}>Upepo Teams</a>: hands-on labs and team projects where ideas are first tried.
              </p>
            </li>
            <li className="here">
              <span className="step">You are here</span>
              <h3>Upepo Kiota</h3>
              <p>Incubation: the strongest ideas are explored, built, validated and made venture-ready.</p>
            </li>
            <li>
              <span className="step">After</span>
              <h3>Upepo Ventures</h3>
              <p>
                <a href={ECOSYSTEM.ventures}>Acceleration and investment</a> for venture-ready projects, with launch media from <a href={ECOSYSTEM.studio}>Upepo Studio</a>.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="stages">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 id="stages">Four stages, at the pace the idea needs.</h2>
          </div>
          <ol className="stages">
            {STAGES.map((s, i) => (
              <li className="stage" key={s.key}>
                <span className="stage-num">{i + 1}</span>
                <h3>{s.name}</h3>
                <p className="muted" style={{ margin: 0 }}>{s.summary}</p>
              </li>
            ))}
          </ol>
          <p style={{ marginTop: "1.25rem" }}>
            <Link href="/programme">See what each stage produces →</Link>
          </p>
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="offer">
        <div className="container grid grid-2">
          <div className="card">
            <span className="eyebrow">What Kiota offers</span>
            <h2 id="offer" style={{ fontSize: "1.5rem" }}>Support that fits a technical founder.</h2>
            <ul className="ticks">{OFFERS.map((o) => <li key={o}>{o}</li>)}</ul>
          </div>
          <div className="card">
            <span className="eyebrow">Who it&rsquo;s for</span>
            <h2 style={{ fontSize: "1.5rem" }}>Builders with something that works.</h2>
            <ul className="ticks">{WHO.map((o) => <li key={o}>{o}</li>)}</ul>
            <p className="muted" style={{ marginTop: "1rem" }}>
              You don&rsquo;t need a company, a pitch deck or funding to apply. A working prototype, or clear evidence that the problem is real, matters more.
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="look">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">What we look for</span>
            <h2 id="look">Strong applications show three things.</h2>
          </div>
          <div className="grid grid-3">
            {LOOK_FOR.map((l) => (
              <div className="card" key={l.title}>
                <h3>{l.title}</h3>
                <p className="muted">{l.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta">
            <div>
              <h2>Have something that works?</h2>
              <p>Applying takes about 15 minutes and you can follow its status in your workspace.</p>
            </div>
            <Link className="btn btn-primary" href="/apply">Start your application</Link>
          </div>
        </div>
      </section>
    </>
  );
}
