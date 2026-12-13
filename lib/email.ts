import "server-only";
import { SITE_URL, TEAM_EMAIL } from "@/lib/env";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#f5f8fc;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1a2740">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="font-weight:800;font-size:18px;margin:0 0 18px">Upepo Kiota</p>
<div style="background:#fff;border:1px solid #dde5f0;border-radius:14px;padding:24px">
<h1 style="font-size:20px;margin:0 0 12px;color:#0a1628">${esc(title)}</h1>
${bodyHtml}
</div>
<p style="font-size:12px;color:#5d6c86;margin:16px 0 0">Upepo Kiota, the incubator of the Upepo ecosystem. Questions? Reply to this email or write to ${esc(TEAM_EMAIL)}.</p>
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
<p><a href="${link}" style="display:inline-block;background:#1a62d4;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Open my workspace</a></p>
<p style="color:#4c5a73">We'll email you again when a decision is made.</p>`,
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
    line: "Your project has been accepted into Kiota. Your founder workspace is ready: it shows your stage, milestones and mentor sessions.",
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
  const noteHtml = note ? `<blockquote style="margin:12px 0;padding:10px 14px;border-left:3px solid #c77d1a;background:#fdf7ee;white-space:pre-wrap">${esc(note)}</blockquote>` : "";
  await sendEmail(
    app.contact_email,
    `${copy.subject}: ${app.project_name}`,
    copy.title,
    `<p>Hi ${esc(first)},</p><p>${esc(copy.line)}</p>${noteHtml}<p><a href="${link}">Open my workspace</a></p>`,
    `Hi ${first},\n\n${copy.line}\n\n${note ? note + "\n\n" : ""}${link}`,
  );
}
