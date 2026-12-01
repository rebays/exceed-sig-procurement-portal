import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email delivery configuration (from env):
 *   EMAIL_TRANSPORT   smtp (default when SMTP_HOST is set) | console (log only, for development)
 *   SMTP_HOST, SMTP_PORT (587), SMTP_SECURE ("true" for port 465), SMTP_USER, SMTP_PASSWORD
 *   EMAIL_FROM        e.g. "SIG ICT Procurement <procurement@exceed.com.sb>"
 *   APP_URL           public base URL used in email links
 */
export type EmailMode = "smtp" | "console" | "disabled";

export function emailMode(): EmailMode {
  const explicit = process.env.EMAIL_TRANSPORT?.toLowerCase();
  if (explicit === "console") return "console";
  if (explicit === "smtp" || process.env.SMTP_HOST) return process.env.SMTP_HOST ? "smtp" : "disabled";
  return "disabled";
}

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT ?? 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

export type OutgoingEmail = { to: string; toName: string | null; subject: string; html: string; text: string };

/** Sends one email. Throws on failure so the outbox can schedule a retry. */
export async function deliver(email: OutgoingEmail): Promise<void> {
  const mode = emailMode();
  if (mode === "disabled") throw new Error("Email is not configured (set SMTP_HOST, or EMAIL_TRANSPORT=console)");
  if (mode === "console") {
    console.info(`[email:console] To: ${email.to} | Subject: ${email.subject}\n${email.text}\n`);
    return;
  }
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM ?? process.env.SMTP_USER,
    to: email.toName ? { name: email.toName, address: email.to } : email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });
}
