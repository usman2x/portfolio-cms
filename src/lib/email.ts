import type { EmailAdapter, Payload } from "payload";
import { resendAdapter } from "@payloadcms/email-resend";

// One email setup for the handbook and the newsletter. Resend sends in production; without an
// API key (local development) emails are written to the log so links can be followed by hand.

const fromAddress = (): string =>
  process.env.EMAIL_FROM_ADDRESS || "hello@themuhammadusman.com";
const fromName = (): string => process.env.EMAIL_FROM_NAME || "Muhammad Usman";

const logEmailAdapter: EmailAdapter = () => ({
  name: "log",
  defaultFromAddress: fromAddress(),
  defaultFromName: fromName(),
  sendEmail: async (message) => {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is not set");
    }
    console.info(
      `[email] (not sent, no RESEND_API_KEY) to=${String(message.to)} subject="${message.subject}"\n${message.text ?? ""}`,
    );
  },
});

export const emailAdapter = (): EmailAdapter =>
  process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: fromAddress(),
        defaultFromName: fromName(),
      })
    : logEmailAdapter;

export const leadsInbox = (): string =>
  process.env.LEADS_NOTIFY_EMAIL || fromAddress();

export type OutgoingEmail = {
  headers?: Record<string, string>;
  html: string;
  replyTo?: string;
  subject: string;
  text: string;
  to: string;
};

// Sending never fails a form: the request is already stored, so a provider outage is logged
// and the lead is still visible in the CMS.
export const sendEmail = async (
  payload: Payload,
  email: OutgoingEmail,
  label: string,
): Promise<boolean> => {
  try {
    await payload.sendEmail(email);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[email] ${label} failed: ${message}`);
    return false;
  }
};

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

type Block =
  | { kind: "paragraph"; text: string }
  | { kind: "button"; label: string; href: string }
  | { kind: "small"; text: string; link?: { label: string; href: string } }
  | { kind: "heading"; text: string }
  | { kind: "rows"; rows: [string, string][] };

// Plain, table-free layout with inline styles so it renders the same in every mail client.
export const renderEmail = (
  blocks: Block[],
): { html: string; text: string } => {
  const html = blocks
    .map((block) => {
      switch (block.kind) {
        case "paragraph":
          return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2f2f2f">${escapeHtml(block.text)}</p>`;
        case "heading":
          return `<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#2f2f2f;font-family:Georgia,'Times New Roman',serif;font-weight:600">${escapeHtml(block.text)}</h1>`;
        case "small":
          return `<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6b6b6b">${escapeHtml(block.text)}${
            block.link
              ? ` <a href="${escapeHtml(block.link.href)}" style="color:#6b6b6b">${escapeHtml(block.link.label)}</a>`
              : ""
          }</p>`;
        case "button":
          return `<p style="margin:24px 0"><a href="${escapeHtml(block.href)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#e97a3c;color:#2f2f2f;font-weight:600;text-decoration:none">${escapeHtml(block.label)}</a></p>`;
        case "rows":
          return block.rows
            .map(
              ([key, value]) =>
                `<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#2f2f2f"><strong>${escapeHtml(key)}:</strong><br>${escapeHtml(value || "-").replace(/\n/g, "<br>")}</p>`,
            )
            .join("");
      }
    })
    .join("");

  const text = blocks
    .map((block) => {
      switch (block.kind) {
        case "paragraph":
        case "heading":
          return block.text;
        case "small":
          return block.link
            ? `${block.text} ${block.link.label}: ${block.link.href}`
            : block.text;
        case "button":
          return `${block.label}: ${block.href}`;
        case "rows":
          return block.rows
            .map(([key, value]) => `${key}: ${value || "-"}`)
            .join("\n");
      }
    })
    .join("\n\n");

  return {
    html: `<!doctype html><html><body style="margin:0;padding:24px;background:#f7f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"><div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px">${html}</div></body></html>`,
    text,
  };
};
