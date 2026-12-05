import { EMAIL_RE } from "./github";
import { OPERATOR_SHARE_PERCENT } from "./money";
import { isFundingConfigured } from "./opencollective";

/** The public URL of this site: NEXTAUTH_URL without trailing slashes, else the live site. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  return (env.NEXTAUTH_URL?.trim() || "https://kindlingoss.org").replace(/\/+$/, "");
}

/** Link-preview copy. True in a Practice round and in a prize month, so it names neither. */
export const SHARE_DESCRIPTION =
  "Vote on next month's Pick. Kindling members back open-source projects they believe in, and the Picks are chosen in the open.";

// Where sign-in buttons on the home-page ballot send the visitor back to.
export const BALLOT_PATH = "/#vote";

// The absolute ballot link members share: the site URL plus BALLOT_PATH.
export function ballotUrl(env?: Record<string, string | undefined>): string {
  return siteUrl(env) + BALLOT_PATH;
}

/** Where people reach Kindling: questions, removal and data deletion requests, abuse reports. */
export const CONTACT_ISSUES_URL = "https://github.com/Robertg761/Kindling/issues";

/** KINDLING_CONTACT_EMAIL, trimmed, or null when it's unset or doesn't look like an email. */
export function contactEmail(env: Record<string, string | undefined> = process.env): string | null {
  const value = env.KINDLING_CONTACT_EMAIL?.trim();
  return value && EMAIL_RE.test(value) ? value : null;
}

/** The main way to reach Kindling: the contact email when set, else the GitHub issues page. */
export function contactLink(env?: Record<string, string | undefined>): { label: string; href: string } {
  const email = contactEmail(env);
  return email ? { label: email, href: `mailto:${email}` } : { label: "Kindling's GitHub issues", href: CONTACT_ISSUES_URL };
}

/**
 * Public copy about who holds subscriber money. It flips with money mode so the
 * site can say "once our fiscal host application is approved" until the slug is set.
 */
export function footerMoneyLine(funded = isFundingConfigured()): string {
  const share = `Kindling keeps ${OPERATOR_SHARE_PERCENT}% after fees.`;
  return funded
    ? `Subscriber money is held and paid out by Open Collective, in public. ${share}`
    : `Once our fiscal host application is approved, subscriber money will be held and paid out by Open Collective, in public. ${share}`;
}

/** The site-wide meta description. Flips with money mode. */
export function siteDescription(funded = isFundingConfigured()): string {
  const lead =
    "Subscribers pool $5 a month and vote on which open-source projects get it. Every $200 in the pot funds another Pick";
  return funded
    ? `${lead}, paid out in the open through Open Collective.`
    : `${lead}. Kindling is applying for a fiscal host so prizes can be paid out in the open.`;
}
