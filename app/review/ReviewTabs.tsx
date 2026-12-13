"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/review", label: "Applications" },
  { href: "/review/ventures", label: "Ventures" },
  { href: "/review/cohorts", label: "Cohorts" },
  { href: "/review/mentors", label: "Mentors" },
  { href: "/review/outcomes", label: "Outcomes" },
  { href: "/review/staff", label: "Team and data" },
];

export default function ReviewTabs() {
  const path = usePathname();
  const isCurrent = (href: string) =>
    href === "/review" ? path === "/review" || /^\/review\/[0-9a-f-]{36}$/i.test(path) : path.startsWith(href);
  return (
    <nav className="tabs" aria-label="Review sections">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isCurrent(t.href) ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
