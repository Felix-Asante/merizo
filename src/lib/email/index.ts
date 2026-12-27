import { AppConfig } from "@/config/app-config";
import { appendFile, mkdir } from "node:fs/promises";
import { Resend } from "resend";

export type EmailMessage = {
  to: string;
  subject: string;
  heading: string;
  body: string;
  /** A list under the text, like one part per group. */
  rows?: { title: string; text: string }[];
  action: { label: string; url: string };
  footer: string;
};

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function renderText({ heading, body, rows = [], action, footer }: EmailMessage) {
  const list = rows.map((r) => `${r.title}\n${r.text}\n\n`).join("");
  return `${heading}\n\n${body}\n\n${list}${action.label}: ${action.url}\n\n${footer}`;
}

function renderHtml({ heading, body, rows = [], action, footer }: EmailMessage) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b">
    <div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px">
      <p style="margin:0 0 24px;font-weight:bold">${AppConfig.name}</p>
      <h1 style="margin:0 0 12px;font-size:20px">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 24px;line-height:1.5">${escapeHtml(body)}</p>
      ${rows
        .map(
          (r) =>
            `<p style="margin:0 0 16px;padding-top:16px;border-top:1px solid #e4e4e7;line-height:1.5"><strong>${escapeHtml(r.title)}</strong><br>${escapeHtml(r.text)}</p>`,
        )
        .join("")}
      <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:12px 20px;background:#18181b;color:#ffffff;text-decoration:none;border-radius:8px">${escapeHtml(action.label)}</a>
      <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#52525b">${escapeHtml(footer)}</p>
    </div>
  </body>
</html>`;
}

/** Sends through Resend in production. Elsewhere, appends to temp/emails.log. */
export async function sendEmails(messages: EmailMessage[]) {
  if (process.env.NODE_ENV !== "production") {
    await mkdir("temp", { recursive: true });
    await appendFile(
      "temp/emails.log",
      messages
        .map(
          (m) =>
            `--- ${new Date().toISOString()}\nTo: ${m.to}\nSubject: ${m.subject}\n\n${renderText(m)}\n\n`,
        )
        .join(""),
    );
    return;
  }

  const { error } = await new Resend(process.env.RESEND_API_KEY).batch.send(
    messages.map((m) => ({
      from: process.env.EMAIL_FROM!,
      to: m.to,
      subject: m.subject,
      html: renderHtml(m),
      text: renderText(m),
    })),
  );

  // The SDK returns errors instead of throwing them
  if (error) throw new Error(`Resend ${error.name}: ${error.message}`);
}
