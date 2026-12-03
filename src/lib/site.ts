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
