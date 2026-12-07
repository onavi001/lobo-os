import "server-only";
import nodemailer from "nodemailer";
import { GYM_NAME } from "@/lib/reminders";

/**
 * Correo del gym. Por defecto Gmail con "contraseña de aplicación" (ver README → Recordatorios).
 * SMTP_HOST / SMTP_PORT permiten usar otro proveedor sin tocar código.
 */
function config() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ""); // Google la muestra con espacios
  if (!user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? 465);
  return { host: process.env.SMTP_HOST ?? "smtp.gmail.com", port, secure: port === 465, auth: { user, pass } };
}

export function emailConfigured(): boolean {
  return config() !== null;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendEmail({ to, subject, text }: { to: string; subject: string; text: string }) {
  const cfg = config();
  if (!cfg) throw new Error("Correo no configurado (GMAIL_USER / GMAIL_APP_PASSWORD).");

  const transport = nodemailer.createTransport(cfg);
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111">
${text.split(/\n+/).map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
<p style="color:#666;font-size:13px">— ${GYM_NAME}</p></div>`;

  await transport.sendMail({
    from: { name: GYM_NAME, address: cfg.auth.user },
    to,
    subject,
    text: `${text}\n\n— ${GYM_NAME}`,
    html,
  });
}
