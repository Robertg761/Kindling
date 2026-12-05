import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { picks } from "@/db/schema";
import { closeVoting, castVote, listUnpaidPicks, nominate, outstandingCents, setProjectStatus, upsertUser } from "@/lib/core";
import { notifyWinners, planPayout, sendPrize, syncPrizes, type PrizeDeps } from "@/lib/prizes";
import type { Email } from "@/lib/email";
import { fakeRepo, testDb } from "./db";

const OLD = new Date("2020-01-01T00:00:00Z");
const CLOSE = new Date("2027-01-01T00:05:00Z");
const OC_LINK = (slug: string) => [{ platform: "open_collective", label: "Open Collective", url: `https://opencollective.com/${slug}` }];

function fakeDeps(overrides: Partial<PrizeDeps> = {}) {
  const sent: Email[] = [];
  const calls: string[] = [];
  const hosts: Record<string, string | null> = { kindling: "opensource", samehost: "opensource", otherhost: "foundation" };
  const deps: PrizeDeps = {
    collective: "kindling",
    siteUrl: "https://kindlingoss.org",
    lookupAccount: async (slug) => (slug in hosts ? { slug, hostSlug: hosts[slug], isActive: true } : null),
    contribute: async (input) => {
      calls.push(`contribute ${input.from}->${input.to} ${input.cents}`);
      return { orderId: "order-1" };
    },
    invite: async (input) => {
      calls.push(`invite ${JSON.stringify(input.payee)} ${input.cents}`);
      return { expenseId: "exp-1" };
    },
    expenseStatus: async () => "DRAFT",
    approve: async (id) => {
      calls.push(`approve ${id}`);
      return "APPROVED";
    },
    ownerEmail: async (owner) => (owner === "quiet" ? null : `${owner}@example.com`),
    send: async (email) => {
      sent.push(email);
    },
    ...overrides,
  };
  return { deps, sent, calls };
}

/** A funded December 2026 vote with one winner per project name given. */
async function fundedRound(projectsToWin: { name: string; owner?: string; oc?: string }[]) {
  const db = await testDb();
  const voter = await upsertUser(db, { githubId: "1", login: "voter", avatarUrl: null, githubCreatedAt: OLD });
  await db.execute(`update users set oc_slug = 'voter'`);
  const ids: number[] = [];
  for (const p of projectsToWin) {
    const res = await nominate(db, {
      userId: null,
      repo: fakeRepo(p.name, { owner: p.owner ?? "octo", ...(p.oc ? { fundingLinks: OC_LINK(p.oc) } : {}) }),
      now: new Date("2026-12-02T00:00:00Z"),
    });
    if (!res.ok) throw new Error(res.reason);
    await setProjectStatus(db, res.value.project.id, "approved", new Date("2026-12-02T00:00:00Z"));
    ids.push(res.value.project.id);
  }
  // One voter, one vote each month is the rule, so give every project a vote from its own member.
  for (const [i, id] of ids.entries()) {
    const u = i === 0 ? voter : await upsertUser(db, { githubId: String(10 + i), login: `v${i}`, avatarUrl: null, githubCreatedAt: OLD });
    if (i > 0) await db.execute(`update users set oc_slug = 'v${i}' where id = ${u.id}`);
    const r = await castVote(db, { user: u, projectId: id, now: new Date("2026-12-10T00:00:00Z"), eligible: true, practice: false });
    if (!r.ok) throw new Error(r.reason);
  }
  const outcome = await closeVoting(db, "2026-12", { balanceCents: 100_000, netReceivedCents: 0 }, ["voter", ...ids.map((_, i) => `v${i}`)]);
  if (outcome.status !== "closed") throw new Error("not closed");
  return { db, winners: outcome.winners };
}

describe("planPayout", () => {
  it("contributes to a collective on our host, invites everyone else", async () => {
    const { deps } = fakeDeps();
    const base = (await fundedRound([{ name: "a" }])).winners[0].project;
    expect(await planPayout({ ...base, fundingLinks: OC_LINK("samehost") }, null, deps)).toEqual({ route: "contribution", collective: "samehost" });
    expect(await planPayout({ ...base, fundingLinks: OC_LINK("otherhost") }, null, deps)).toEqual({ route: "invite", payee: { slug: "otherhost" } });
    expect(await planPayout(base, "me@example.com", deps)).toEqual({ route: "invite", payee: { name: "octo", email: "me@example.com" } });
    expect((await planPayout(base, null, deps)).route).toBeNull();
  });
});

describe("sendPrize", () => {
  it("pays a same-host collective at once and can't be sent twice", async () => {
    const { db, winners } = await fundedRound([{ name: "direct", oc: "samehost" }]);
    const { deps, calls } = fakeDeps();
    const pick = winners[0];
    const first = await sendPrize(db, pick.id, CLOSE, deps);
    expect(first.ok).toBe(true);
    expect(calls).toEqual(["contribute kindling->samehost 20000"]);
    expect(await listUnpaidPicks(db)).toHaveLength(0);
    expect(await outstandingCents(db)).toBe(0);
    const again = await sendPrize(db, pick.id, CLOSE, deps);
    expect(again.ok).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it("invites by email, approves when submitted, marks paid when the host pays", async () => {
    const { db, winners } = await fundedRound([{ name: "invited" }]);
    let status = "DRAFT";
    const { deps, calls } = fakeDeps({ expenseStatus: async () => status });
    const pick = winners[0];
    expect((await sendPrize(db, pick.id, CLOSE, deps)).ok).toBe(true);
    expect(calls[0]).toBe(`invite {"name":"octo","email":"octo@example.com"} 20000`);

    await syncPrizes(db, CLOSE, deps);
    expect(await listUnpaidPicks(db)).toHaveLength(1);
    status = "PENDING";
    await syncPrizes(db, CLOSE, deps);
    expect(calls).toContain("approve exp-1");
    status = "PAID";
    await syncPrizes(db, CLOSE, deps);
    expect(await listUnpaidPicks(db)).toHaveLength(0);
  });

  it("releases the pick with a reason when there is no way to reach the winner or OC refuses", async () => {
    const { db, winners } = await fundedRound([{ name: "nobody", owner: "quiet" }]);
    const { deps } = fakeDeps();
    const res = await sendPrize(db, winners[0].id, CLOSE, deps);
    expect(res.ok).toBe(false);
    const [row] = await db.select().from(picks).where(eq(picks.id, winners[0].id));
    expect(row.payoutSentAt).toBeNull();
    expect(row.payoutError).toMatch(/no Open Collective/);

    const refusing = fakeDeps({ invite: async () => Promise.reject(new Error("nope")) }).deps;
    await db.update(picks).set({ contactEmail: "q@example.com" }).where(eq(picks.id, winners[0].id));
    const res2 = await sendPrize(db, winners[0].id, CLOSE, refusing);
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect(res2.reason).toMatch(/nope/);
    expect((await sendPrize(db, winners[0].id, CLOSE, deps)).ok).toBe(true);
  });

  it("resets a declined invite so it can be sent again", async () => {
    const { db, winners } = await fundedRound([{ name: "declined" }]);
    const { deps } = fakeDeps({ expenseStatus: async () => "INVITE_DECLINED" });
    await sendPrize(db, winners[0].id, CLOSE, deps);
    await syncPrizes(db, CLOSE, deps);
    const [row] = await db.select().from(picks).where(eq(picks.id, winners[0].id));
    expect(row.payoutSentAt).toBeNull();
    expect(row.payoutError).toMatch(/invite declined/);
  });
});

describe("notifyWinners", () => {
  it("emails each prize winner once, with the right next step", async () => {
    const { db } = await fundedRound([{ name: "one", oc: "samehost" }, { name: "two", owner: "solo" }, { name: "three", owner: "quiet" }]);
    const { deps, sent } = fakeDeps();
    const log = await notifyWinners(db, CLOSE, deps);
    expect(sent.map((e) => e.to).sort()).toEqual(["octo@example.com", "solo@example.com"]);
    expect(log.some((l) => l.endsWith("no email"))).toBe(true);
    const direct = sent.find((e) => e.to === "octo@example.com")!;
    expect(direct.subject).toBe("octo/one is a Kindling Pick for January 2027");
    expect(direct.text).toMatch(/nothing to fill in/);
    expect(sent.find((e) => e.to === "solo@example.com")!.text).toMatch(/invitation/);

    await notifyWinners(db, CLOSE, deps);
    expect(sent).toHaveLength(2);
  });

  it("doesn't email practice picks or when email is off", async () => {
    const db = await testDb();
    const u = await upsertUser(db, { githubId: "1", login: "v", avatarUrl: null, githubCreatedAt: OLD });
    const res = await nominate(db, { userId: null, repo: fakeRepo("practice"), now: new Date("2026-11-02T00:00:00Z"), status: "approved" });
    if (!res.ok) throw new Error(res.reason);
    await castVote(db, { user: u, projectId: res.value.project.id, now: new Date("2026-11-10T00:00:00Z"), eligible: true, practice: false });
    await closeVoting(db, "2026-11", null);
    const { deps, sent } = fakeDeps();
    await notifyWinners(db, new Date("2026-12-01T00:05:00Z"), deps);
    expect(sent).toHaveLength(0);
    expect(await notifyWinners(db, CLOSE, { ...deps, send: null })).toEqual(["email isn't set up"]);
  });
});
