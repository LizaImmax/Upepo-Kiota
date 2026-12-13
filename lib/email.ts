import "server-only";
import { SITE_URL, TEAM_EMAIL } from "@/lib/env";
import { ECOSYSTEM } from "@/lib/content";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f8f8;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1a2e33">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px"><img src="${SITE_URL}/brand/kiota-logo-email.jpg" width="160" alt="Upepo Kiota" style="display:block;border:0;border-radius:10px"></p>
<div style="background:#fff;border:1px solid #d8e4e5;border-radius:14px;padding:24px">
<h1 style="font-size:20px;margin:0 0 12px;color:#0b1f24">${esc(title)}</h1>
${bodyHtml}
</div>
<p style="font-size:12px;color:#4a5f64;margin:16px 0 0">Upepo Kiota, the incubator of the Upepo ecosystem. Questions? Reply to this email or write to ${esc(TEAM_EMAIL)}.</p>
</div></body></html>`;
}

/** Sends an email with Resend. Does nothing (and returns false) when Resend
 *  isn't configured; a failed email never blocks saving an application. */
export async function sendEmail(to: string, subject: string, title: string, bodyHtml: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.KIOTA_FROM_EMAIL;
  if (!key || !from) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: TEAM_EMAIL, subject, html: layout(title, bodyHtml), text }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function emailApplicationReceived(app: { contact_name: string; contact_email: string; project_name: string }) {
  const link = `${SITE_URL}/workspace`;
  const first = app.contact_name.split(/\s+/)[0];
  await sendEmail(
    app.contact_email,
    `We received your Kiota application: ${app.project_name}`,
    "Application received",
    `<p>Hi ${esc(first)},</p>
<p>Thank you for applying to Upepo Kiota with <strong>${esc(app.project_name)}</strong>. Every application is read by the Kiota team.</p>
<p>You can follow its status, edit it until review starts, or withdraw it from your workspace:</p>
<p><a href="${link}" style="display:inline-block;background:#17606a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Open my workspace</a></p>
<p style="color:#4a5f64">We'll email you again when a decision is made.</p>`,
    `Hi ${first},\n\nThank you for applying to Upepo Kiota with ${app.project_name}. Every application is read by the Kiota team.\n\nFollow its status, edit it or withdraw it at ${link}\n\nWe'll email you again when a decision is made.`,
  );
}

export async function emailTeamNewApplication(app: { id: string; project_name: string; one_liner: string; contact_name: string }) {
  const link = `${SITE_URL}/review/${app.id}`;
  await sendEmail(
    TEAM_EMAIL,
    `New Kiota application: ${app.project_name}`,
    "New application",
    `<p><strong>${esc(app.project_name)}</strong> by ${esc(app.contact_name)}</p><p>${esc(app.one_liner)}</p>
<p><a href="${link}">Review it</a></p>`,
    `${app.project_name} by ${app.contact_name}\n${app.one_liner}\n\nReview it: ${link}`,
  );
}

const DECISION_COPY: Record<string, { subject: string; title: string; line: string }> = {
  shortlisted: {
    subject: "Your Kiota application is shortlisted",
    title: "You're on the shortlist",
    line: "Your application has been shortlisted. The Kiota team may get in touch to talk it through.",
  },
  accepted: {
    subject: "Welcome to Upepo Kiota",
    title: "You're in",
    line: "Your project has been accepted into Kiota. Your founder workspace is ready: it shows your stage, milestones and mentor sessions. The first step there is to read and accept the participant agreement (you keep your work, and Kiota takes no equity).",
  },
  declined: {
    subject: "An update on your Kiota application",
    title: "Not this time",
    line: "Thank you for applying. We're not able to offer a place this time.",
  },
};

export async function emailDecision(app: { contact_name: string; contact_email: string; project_name: string }, status: string, note: string) {
  const copy = DECISION_COPY[status];
  if (!copy) return;
  const link = `${SITE_URL}/workspace`;
  const first = app.contact_name.split(/\s+/)[0];
  const noteHtml = note ? `<blockquote style="margin:12px 0;padding:10px 14px;border-left:3px solid #dc7c38;background:#fbf1e9;white-space:pre-wrap">${esc(note)}</blockquote>` : "";
  await sendEmail(
    app.contact_email,
    `${copy.subject}: ${app.project_name}`,
    copy.title,
    `<p>Hi ${esc(first)},</p><p>${esc(copy.line)}</p>${noteHtml}<p><a href="${link}">Open my workspace</a></p>`,
    `Hi ${first},\n\n${copy.line}\n\n${note ? note + "\n\n" : ""}${link}`,
  );
}

const HANDOFF_COPY: Record<string, { title: string; line: string; link?: string; linkText?: string }> = {
  ventures: {
    title: "Your next step: Upepo Ventures",
    line: "The Kiota team is introducing your venture to Upepo Ventures for acceleration and investment conversations. Nothing is agreed until you decide, and any investment terms are discussed separately, in writing.",
    link: ECOSYSTEM.ventures,
    linkText: "Visit Upepo Ventures",
  },
  studio: {
    title: "Your next step: Upepo Studio",
    line: "The Kiota team is introducing your venture to Upepo Studio to help with launch media.",
    link: ECOSYSTEM.studio,
    linkText: "Visit Upepo Studio",
  },
  independent: {
    title: "Congratulations on graduating",
    line: "You're continuing independently. Your workspace stays open, and the Kiota team is happy to hear how it goes.",
  },
  paused: {
    title: "An update on your venture",
    line: "Your venture is marked as paused in Kiota. Your workspace stays open, and you're welcome to pick it up again.",
  },
};

export async function emailHandoff(app: { contact_name: string; contact_email: string; project_name: string }, step: string, note: string) {
  const copy = HANDOFF_COPY[step];
  if (!copy) return;
  const first = app.contact_name.split(/\s+/)[0];
  const noteHtml = note ? `<blockquote style="margin:12px 0;padding:10px 14px;border-left:3px solid #dc7c38;background:#fbf1e9;white-space:pre-wrap">${esc(note)}</blockquote>` : "";
  const linkHtml = copy.link ? `<p><a href="${copy.link}">${esc(copy.linkText!)}</a></p>` : "";
  await sendEmail(
    app.contact_email,
    `${copy.title}: ${app.project_name}`,
    copy.title,
    `<p>Hi ${esc(first)},</p><p>${esc(copy.line)}</p>${noteHtml}${linkHtml}<p><a href="${SITE_URL}/workspace">Open my workspace</a></p>`,
    `Hi ${first},\n\n${copy.line}\n\n${note ? note + "\n\n" : ""}${copy.link ? copy.link + "\n" : ""}${SITE_URL}/workspace`,
  );
}

export async function emailTeamNewMentor(m: { name: string; role: string; focus: string }) {
  const link = `${SITE_URL}/review/mentors`;
  await sendEmail(
    TEAM_EMAIL,
    `New Kiota mentor sign-up: ${m.name}`,
    "New mentor sign-up",
    `<p><strong>${esc(m.name)}</strong>, ${esc(m.role)}</p><p>Helps with: ${esc(m.focus)}</p><p><a href="${link}">Review it</a></p>`,
    `${m.name}, ${m.role}\nHelps with: ${m.focus}\n\nReview it: ${link}`,
  );
}

export async function emailMentorApproved(m: { name: string; email: string }) {
  const first = m.name.split(/\s+/)[0];
  await sendEmail(
    m.email,
    "Welcome to the Kiota mentor roster",
    "Welcome, mentor",
    `<p>Hi ${esc(first)},</p><p>Thank you for offering your time. You're now on the Upepo Kiota mentor roster, and the team will be in touch when a venture needs your experience.</p><p><a href="${SITE_URL}/mentors/agreement">Read the mentor agreement again</a></p>`,
    `Hi ${first},\n\nThank you for offering your time. You're now on the Upepo Kiota mentor roster, and the team will be in touch when a venture needs your experience.\n\nMentor agreement: ${SITE_URL}/mentors/agreement`,
  );
}
