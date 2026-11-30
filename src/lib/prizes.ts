/**
 * Getting a Prize to a Pick: telling the winner, sending the money through Open Collective, and
 * noticing when it has been paid.
 *
 * Two ways the money can leave Kindling's collective, picked per winner:
 *
 * - **contribution**: the project has its own collective on the same fiscal host as Kindling.
 *   Kindling contributes $200 from its balance straight to that collective. Open Collective
 *   moves it at once, with no fees and nothing for the winner to fill in.
 * - **invite**: everyone else. Kindling drafts a $200 expense with the amount and title locked,
 *   and Open Collective emails the winner (or, for a collective on another host, that host's
 *   admins) an invitation. They confirm who they are and where to send the money, then the
 *   daily job approves it and the fiscal host pays it. Open Collective can't pay anyone without
 *   those payout details, so this step can't be removed.
 *
 * Every Open Collective and email call goes through `PrizeDeps`, so tests can stand in for them.
 */
import { and, asc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { picks, projects, type FundingLink, type PayoutRoute, type Project } from "@/db/schema";
import type { Db } from "@/db/types";
import type { Result } from "./core";
import { sendEmail, isEmailConfigured, type Email } from "./email";
import { EMAIL_RE, getOwnerPublicEmail } from "./github";
import { formatUsd } from "./money";
import { formatMonth } from "./month";
import {
  approveExpense,
  collectiveSlug,
  contributeFromBalance,
  getAccountHost,
  getExpenseStatus,
  invitePrizeExpense,
  parseProfileInput,
  type ExpensePayee,
} from "./opencollective";

export type PrizeDeps = {
  /** Kindling's collective slug. */
  collective: string;
  siteUrl: string;
  lookupAccount: (slug: string) => Promise<{ slug: string; hostSlug: string | null; isActive: boolean } | null>;
  contribute: (input: { from: string; to: string; cents: number; description: string }) => Promise<{ orderId: string }>;
  invite: (input: { from: string; payee: ExpensePayee; cents: number; description: string; note: string }) => Promise<{ expenseId: string }>;
  expenseStatus: (id: string) => Promise<string | null>;
  approve: (id: string) => Promise<string>;
  ownerEmail: (owner: string) => Promise<string | null>;
  /** Null when email isn't set up. */
  send: ((email: Email) => Promise<void>) | null;
};

export function defaultPrizeDeps(): PrizeDeps | null {
  const collective = collectiveSlug();
  if (!collective) return null;
  return {
    collective,
    siteUrl: (process.env.NEXTAUTH_URL?.trim() || "https://kindlingoss.org").replace(/\/+$/, ""),
    lookupAccount: (slug) => getAccountHost(slug),
    contribute: (input) => contributeFromBalance(input),
    invite: (input) => invitePrizeExpense(input),
    expenseStatus: (id) => getExpenseStatus(id),
    approve: (id) => approveExpense(id),
    ownerEmail: (owner) => getOwnerPublicEmail(owner),
    send: isEmailConfigured() ? (email) => sendEmail(email) : null,
  };
}

/** The project's own collective, from the open_collective entry in its FUNDING.yml. */
export function projectCollectiveSlug(links: FundingLink[]): string | null {
  const link = links.find((l) => l.platform === "open_collective");
  return link ? parseProfileInput(link.url) : null;
}

export type PayoutPlan =
  | { route: "contribution"; collective: string }
  | { route: "invite"; payee: ExpensePayee }
  | { route: null; reason: string };

/** Decides how this project's prize leaves the collective. Reads Open Collective, sends nothing. */
export async function planPayout(project: Project, contactEmail: string | null, deps: PrizeDeps): Promise<PayoutPlan> {
  const own = projectCollectiveSlug(project.fundingLinks);
  if (own) {
    const [theirs, ours] = await Promise.all([deps.lookupAccount(own), deps.lookupAccount(deps.collective)]);
    if (theirs?.isActive && theirs.hostSlug && theirs.hostSlug === ours?.hostSlug) return { route: "contribution", collective: theirs.slug };
    if (theirs?.isActive) return { route: "invite", payee: { slug: theirs.slug } };
  }
  if (contactEmail) return { route: "invite", payee: { name: project.owner, email: contactEmail } };
  return {
    route: null,
    reason: `${project.owner}/${project.name} has no Open Collective and no public email. Add an email for them first.`,
  };
}

function prizeTitle(project: Project, month: string) {
  return `Kindling Pick prize, ${formatMonth(month)}: ${project.owner}/${project.name}`;
}

async function loadPick(db: Db, pickId: number) {
  const [row] = await db.select({ pick: picks, project: projects }).from(picks).innerJoin(projects, eq(projects.id, picks.projectId)).where(eq(picks.id, pickId)).limit(1);
  return row ?? null;
}

/** The email to reach a winner: the one on the pick, or the owner's public GitHub email (saved to the pick). */
async function contactFor(db: Db, pickId: number, current: string | null, project: Project, deps: PrizeDeps) {
  if (current) return current;
  const found = await deps.ownerEmail(project.owner).catch(() => null);
  if (found) await db.update(picks).set({ contactEmail: found }).where(eq(picks.id, pickId));
  return found;
}

/**
 * Sends one Pick's prize. The pick is claimed in the database first, so a double click or two
 * operators can't send it twice. If Open Collective refuses, the claim is released with the reason.
 */
export async function sendPrize(db: Db, pickId: number, now: Date, deps: PrizeDeps): Promise<Result<string>> {
  const [claimed] = await db
    .update(picks)
    .set({ payoutSentAt: now, payoutError: null })
    .where(and(eq(picks.id, pickId), isNull(picks.paidAt), isNull(picks.payoutSentAt), sql`${picks.amountCents} > 0`))
    .returning({ id: picks.id });
  if (!claimed) return { ok: false, reason: "That prize was already sent or paid." };

  const release = async (reason: string): Promise<Result<string>> => {
    await db.update(picks).set({ payoutSentAt: null, payoutRoute: null, ocPayoutId: null, payoutError: reason }).where(eq(picks.id, pickId));
    return { ok: false, reason };
  };

  try {
    const row = await loadPick(db, pickId);
    if (!row) return release("That pick no longer exists.");
    const { pick, project } = row;
    const name = `${project.owner}/${project.name}`;
    const plan = await planPayout(project, await contactFor(db, pickId, pick.contactEmail, project, deps), deps);
    if (plan.route === null) return release(plan.reason);

    const description = prizeTitle(project, pick.month);
    if (plan.route === "contribution") {
      const { orderId } = await deps.contribute({ from: deps.collective, to: plan.collective, cents: pick.amountCents, description });
      await record(db, pickId, "contribution", orderId, now);
      return { ok: true, value: `Sent ${formatUsd(pick.amountCents)} to opencollective.com/${plan.collective}. It's paid.` };
    }

    const { expenseId } = await deps.invite({
      from: deps.collective,
      payee: plan.payee,
      cents: pick.amountCents,
      description,
      note: `${name} won a Kindling Pick for ${formatMonth(pick.month)}. The ${formatUsd(pick.amountCents)} is already filled in: confirm where to send it and submit. ${deps.siteUrl}`,
    });
    await record(db, pickId, "invite", expenseId, null);
    const who = "slug" in plan.payee ? `the admins of opencollective.com/${plan.payee.slug}` : plan.payee.email;
    return { ok: true, value: `Open Collective invited ${who} to accept ${formatUsd(pick.amountCents)}. Kindling approves it once they submit, then the host pays.` };
  } catch (error) {
    return release(`Open Collective refused: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function record(db: Db, pickId: number, route: PayoutRoute, ocPayoutId: string, paidAt: Date | null) {
  await db.update(picks).set({ payoutRoute: route, ocPayoutId, ...(paidAt ? { paidAt } : {}) }).where(eq(picks.id, pickId));
}

const GIVE_UP = new Set(["REJECTED", "CANCELED", "INVITE_DECLINED", "SPAM"]);

/**
 * Follows invited prize expenses. When the winner submits, Kindling approves it (the operator
 * already chose to send it). When the host pays, the pick is marked paid. If the invite is
 * declined or rejected, the pick goes back to "not sent" with the reason.
 */
export async function syncPrizes(db: Db, now: Date, deps: PrizeDeps): Promise<string[]> {
  const open = await db
    .select()
    .from(picks)
    .where(and(eq(picks.payoutRoute, "invite"), isNull(picks.paidAt), isNotNull(picks.ocPayoutId)))
    .orderBy(asc(picks.id));
  const log: string[] = [];
  for (const pick of open) {
    try {
      const status = await deps.expenseStatus(pick.ocPayoutId!);
      if (status === "PENDING") {
        await deps.approve(pick.ocPayoutId!);
        log.push(`pick ${pick.id}: approved`);
      } else if (status === "PAID") {
        await db.update(picks).set({ paidAt: now }).where(and(eq(picks.id, pick.id), isNull(picks.paidAt)));
        log.push(`pick ${pick.id}: paid`);
      } else if (status === null || GIVE_UP.has(status)) {
        await db
          .update(picks)
          .set({ payoutRoute: null, ocPayoutId: null, payoutSentAt: null, payoutError: `The Open Collective expense is ${status?.toLowerCase().replace(/_/g, " ") ?? "gone"}. Send it again, or pay it another way and mark it paid.` })
          .where(eq(picks.id, pick.id));
        log.push(`pick ${pick.id}: ${status ?? "missing"}, reset`);
      }
    } catch (error) {
      log.push(`pick ${pick.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return log;
}

/** Only prizes awarded in the last few weeks get the "you won" email, so a late setup doesn't email old winners. */
const NOTIFY_WINDOW_DAYS = 40;

export function winnerEmail(input: { project: Project; month: string; cents: number; plan: PayoutPlan; to: string; siteUrl: string }): Email {
  const { project, month, cents, plan, siteUrl } = input;
  const name = `${project.owner}/${project.name}`;
  const amount = formatUsd(cents);
  const how =
    plan.route === "contribution"
      ? `Kindling will send the ${amount} straight to your Open Collective, opencollective.com/${plan.collective}, in the next few days. There's nothing to fill in.`
      : plan.route === "invite" && "slug" in plan.payee
        ? `Open Collective will email the admins of opencollective.com/${plan.payee.slug} an invitation to accept the ${amount} in the next few days. The amount is already filled in; they confirm where the money goes and submit.`
        : `In the next few days Open Collective will email you an invitation to accept the ${amount}. The amount is already filled in. You only confirm who you are and where to send it (bank account or PayPal). Open Collective needs that to pay anyone, and Kindling never sees those details.`;
  return {
    to: input.to,
    subject: `${name} is a Kindling Pick for ${formatMonth(month)}`,
    text: [
      "Hi,",
      "",
      `Kindling's subscribers voted ${name} a Kindling Pick for ${formatMonth(month)}. It comes with a ${amount} prize from the community pot, no strings attached. Thank you for building it.`,
      "",
      how,
      "",
      `Your Pick page: ${siteUrl}/p/${encodeURIComponent(project.owner)}/${encodeURIComponent(project.name)}`,
      "",
      "Questions, or would you rather not take the money? Just reply to this email.",
      "",
      `Kindling (${siteUrl})`,
    ].join("\n"),
  };
}

/**
 * Emails each recent prize-winning Pick that hasn't been told yet. Picks with no email to use
 * are skipped and show up in /admin. Safe to run every day.
 */
export async function notifyWinners(db: Db, now: Date, deps: PrizeDeps, onlyPickId?: number): Promise<string[]> {
  if (!deps.send) return ["email isn't set up"];
  const since = new Date(now.getTime() - NOTIFY_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ pick: picks, project: projects })
    .from(picks)
    .innerJoin(projects, eq(projects.id, picks.projectId))
    .where(and(isNull(picks.notifiedAt), sql`${picks.amountCents} > 0`, gte(picks.createdAt, since), onlyPickId ? eq(picks.id, onlyPickId) : undefined))
    .orderBy(asc(picks.id));
  const log: string[] = [];
  for (const { pick, project } of rows) {
    try {
      const to = await contactFor(db, pick.id, pick.contactEmail, project, deps);
      if (!to) {
        log.push(`pick ${pick.id}: no email`);
        continue;
      }
      const plan = await planPayout(project, to, deps);
      // Claim first so two runs at once can't both send.
      const [claimed] = await db.update(picks).set({ notifiedAt: now }).where(and(eq(picks.id, pick.id), isNull(picks.notifiedAt))).returning({ id: picks.id });
      if (!claimed) continue;
      try {
        await deps.send(winnerEmail({ project, month: pick.month, cents: pick.amountCents, plan, to, siteUrl: deps.siteUrl }));
        log.push(`pick ${pick.id}: emailed`);
      } catch (error) {
        await db.update(picks).set({ notifiedAt: null }).where(eq(picks.id, pick.id));
        throw error;
      }
    } catch (error) {
      log.push(`pick ${pick.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return log;
}

/** Sets the email for a winner (the operator found one by hand). */
export async function setContactEmail(db: Db, pickId: number, email: string): Promise<Result<undefined>> {
  const value = email.trim();
  if (!EMAIL_RE.test(value)) return { ok: false, reason: "That doesn't look like an email address." };
  await db.update(picks).set({ contactEmail: value }).where(eq(picks.id, pickId));
  return { ok: true, value: undefined };
}
