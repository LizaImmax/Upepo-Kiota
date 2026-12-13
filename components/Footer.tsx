import Image from "next/image";
import Link from "next/link";
import { ECOSYSTEM } from "@/lib/content";
import { TEAM_EMAIL } from "@/lib/env";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">
              <Image className="brand-mark" src="/brand/kiota-emblem.png" alt="" width={42} height={42} />
              <span>Upepo <span className="brand-kiota">Kiota</span></span>
            </p>
            <p className="muted small">The incubator of the Upepo ecosystem. Kiota is Swahili for &ldquo;nest&rdquo;.</p>
          </div>
          <div>
            <h2>Kiota</h2>
            <ul>
              <li><Link href="/programme">Programme</Link></li>
              <li><Link href="/cohorts">Cohorts</Link></li>
              <li><Link href="/mentors">Mentors</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
              <li><Link href="/apply">Apply</Link></li>
            </ul>
          </div>
          <div>
            <h2>Upepo ecosystem</h2>
            <ul>
              <li><a href={ECOSYSTEM.labs}>Upepo Labs</a></li>
              <li><a href={ECOSYSTEM.teams}>Upepo Teams</a></li>
              <li><a href={ECOSYSTEM.ventures}>Upepo Ventures</a></li>
              <li><a href={ECOSYSTEM.studio}>Upepo Studio</a></li>
              <li><a href={ECOSYSTEM.network}>Upepo Network</a></li>
            </ul>
          </div>
          <div>
            <h2>Contact</h2>
            <ul>
              <li><a href={`mailto:${TEAM_EMAIL}`}>{TEAM_EMAIL}</a></li>
              <li><Link href="/privacy">Privacy</Link></li>
              <li><Link href="/agreement">Participant agreement</Link></li>
              <li><Link href="/mentors/agreement">Mentor agreement</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} Upepo Kiota, part of the Upepo ecosystem.</span>
          <span>Founders keep ownership of their ideas.</span>
        </div>
      </div>
    </footer>
  );
}
