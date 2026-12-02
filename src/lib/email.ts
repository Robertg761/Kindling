/**
 * Sends Kindling's few emails through Resend's HTTP API (https://resend.com/docs/api-reference).
 * Needs RESEND_API_KEY and KINDLING_EMAIL_FROM (an address on a domain verified in Resend, like
 * "Kindling <hello@kindlingoss.org>"). Without them nothing is sent and callers say so.
 */
const TIMEOUT_MS = 8000;

type FetchLike = typeof fetch;

export type Email = { to: string; subject: string; text: string; replyTo?: string };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.KINDLING_EMAIL_FROM?.trim());
}

export class EmailError extends Error {}

export async function sendEmail(email: Email, options: { fetchImpl?: FetchLike } = {}): Promise<void> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.KINDLING_EMAIL_FROM?.trim();
  if (!key || !from) throw new EmailError("Email isn't set up (RESEND_API_KEY and KINDLING_EMAIL_FROM).");
  const replyTo = email.replyTo ?? process.env.KINDLING_EMAIL_REPLY_TO?.trim();
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "kindling" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new EmailError("Couldn't reach the email service.");
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new EmailError(`The email service returned ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}.`);
  }
}
