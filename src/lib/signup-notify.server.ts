import nodemailer from "nodemailer";

export const SIGNUP_NOTIFY_TO = "contact@devis-connect.fr";

export type SignupInfo = {
  email: string;
  fullName?: string | null;
  phone?: string | null;
  role?: string | null;
  createdAt?: string | Date | null;
};

const esc = (s: unknown) =>
  String(s ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function transport() {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

function row(s: SignupInfo) {
  const date = s.createdAt ? new Date(s.createdAt).toLocaleString("fr-FR", { timeZone: "America/Guadeloupe" }) : "—";
  return `<tr><td>${esc(date)}</td><td>${esc(s.fullName)}</td><td>${esc(s.email)}</td><td>${esc(s.phone)}</td><td>${esc(s.role)}</td></tr>`;
}

export async function sendSignupNotification(signups: SignupInfo[], subject?: string) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.warn("[signup-notify] SMTP non configuré");
    return;
  }
  const html = `<div style="font-family:Arial,sans-serif"><h2>Devis Connect — ${signups.length > 1 ? "Dernières inscriptions" : "Nouvelle inscription"}</h2>
<table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Date</th><th>Nom</th><th>Email</th><th>Téléphone</th><th>Rôle</th></tr>${signups.map(row).join("")}</table></div>`;
  await transport().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: SIGNUP_NOTIFY_TO,
    subject: subject ?? `Nouvelle inscription : ${signups[0]?.fullName ?? signups[0]?.email} (${signups[0]?.role ?? ""})`,
    html,
  });
}
