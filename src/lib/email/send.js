import nodemailer from "nodemailer";
import { getConfig } from "../config.js";

let transporter;

function getTransporter() {
  const config = getConfig();
  if (!config.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(config.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text }) {
  const config = getConfig();
  const t = getTransporter();

  if (!t) {
    if (config.NODE_ENV === "production") {
      throw new Error("SMTP is not configured.");
    }
    // Development only: print the email so links can be copied from the terminal.
    console.log(`[dev email] to: ${to}\nsubject: ${subject}\n${text}\n`);
    return;
  }

  await t.sendMail({ from: config.EMAIL_FROM, to, subject, text });
}