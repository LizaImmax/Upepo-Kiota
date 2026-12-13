"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/programme", label: "Programme" },
  { href: "/cohorts", label: "Cohorts" },
  { href: "/mentors", label: "Mentors" },
  { href: "/faq", label: "FAQ" },
];

export default function Header({ signedIn, isStaff }: { signedIn: boolean; isStaff: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const current = (href: string) => (pathname === href || pathname.startsWith(href + "/") ? "page" : undefined);

  return (
    <header className="site-header" data-open={open}>
      <div className="container">
        <Link className="brand" href="/" aria-label="Upepo Kiota home">
          <Image className="brand-mark" src="/brand/kiota-emblem.png" alt="" width={42} height={42} priority />
          <span className="brand-name">
            Upepo <span className="brand-kiota">Kiota</span>
            <small>Incubator · Upepo ecosystem</small>
          </span>
        </Link>
        <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav className="nav" id="site-nav" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)}>
              {l.label}
            </Link>
          ))}
          {isStaff && (
            <Link href="/review" aria-current={current("/review")}>
              Review
            </Link>
          )}
          {signedIn ? (
            <Link href="/workspace" aria-current={current("/workspace")}>
              Workspace
            </Link>
          ) : (
            <Link href="/signin" aria-current={current("/signin")}>
              Sign in
            </Link>
          )}
          <Link className="btn btn-primary btn-small" href="/apply">
            Apply
          </Link>
        </nav>
      </div>
    </header>
  );
}
