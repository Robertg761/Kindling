import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { picks, rounds, votes } from "@/db/schema";
import type { Db } from "@/db/types";
import { castVote, getFeaturedPicks, nominate, setProjectStatus, upsertUser } from "@/lib/core";
import { fakeRepo, testDb } from "./db";

const state = vi.hoisted(() => ({ db: null as Db | null }));
const prizes = vi.hoisted(() => ({ defaultPrizeDeps: vi.fn(), notifyWinners: vi.fn(), syncPrizes: vi.fn() }));

vi.mock("@/db", () => ({
  getDb: () => {
    if (!state.db) throw new Error("test db not set");
    return state.db;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prizes", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/prizes")>()), ...prizes }));

const { GET } = await import("../app/api/cron/close-month/route");

const OLD = new Date("2020-01-01T00:00:00Z");
// The cron runs on 1 January 2027, so the month it closes is December 2026.
const CRON_RUN = new Date("2027-01-01T00:05:00Z");

const CRON_URL = "https://kindlingoss.org/api/cron/close-month";
const get = (headers: HeadersInit = {}) => GET(new Request(CRON_URL, { headers }));

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "");
  vi.stubEnv("KINDLING_OC_SLUG", "");
  prizes.defaultPrizeDeps.mockReturnValue(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  state.db = null;
  vi.resetAllMocks();
});

describe("close-month cron auth", () => {
  it("rejects a missing or wrong bearer token when CRON_SECRET is set", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    for (const authorization of [null, "Bearer nope", "s3cret", "bearer s3cret"]) {
      const res = await get(authorization ? { authorization } : {});
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "unauthorized" });
    }
  });

  it("stays open without a bearer token when CRON_SECRET is unset", async () => {
    state.db = await decemberVote();
    vi.useFakeTimers({ toFake: ["Date"], now: CRON_RUN });
    expect((await get()).status).toBe(200);
  });
});

/** A practice-round December 2026 vote: one approved project with one vote. */
async function decemberVote() {
  const db = await testDb();
  const voter = await upsertUser(db, { githubId: "1", login: "voter", avatarUrl: null, githubCreatedAt: OLD });
  const res = await nominate(db, { userId: voter.id, repo: fakeRepo("spark"), now: new Date("2026-12-02T00:00:00Z") });
  if (!res.ok) throw new Error(res.reason);
  await setProjectStatus(db, res.value.project.id, "approved", new Date("2026-12-02T00:00:00Z"));
  const vote = await castVote(db, { user: voter, projectId: res.value.project.id, now: new Date("2026-12-10T00:00:00Z"), eligible: true, practice: false });
  if (!vote.ok) throw new Error(vote.reason);
  return db;
}

describe("close-month cron", () => {
  it("closes last month once and reports already-closed on a second run", async () => {
    const db = (state.db = await decemberVote());
    vi.useFakeTimers({ toFake: ["Date"], now: CRON_RUN });

    const first = await get();
    expect(first.status).toBe(200);
    expect(await first.json()).toMatchObject({ voteMonth: "2026-12", status: "closed", funded: false, winners: ["octo/spark"] });

    const second = await get();
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ voteMonth: "2026-12", status: "already-closed" });

    const rows = await db.select().from(rounds);
    expect(rows.map((r) => r.voteMonth)).toEqual(["2026-12"]);
  });

  it.each([
    { failing: "notifyWinners", notified: ["notify failed: Error: down"], synced: ["synced"] },
    { failing: "syncPrizes", notified: ["notified"], synced: ["sync failed: Error: down"] },
  ] as const)("still closes the month when $failing throws", async ({ failing, notified, synced }) => {
    const db = (state.db = await decemberVote());
    vi.useFakeTimers({ toFake: ["Date"], now: CRON_RUN });
    prizes.defaultPrizeDeps.mockReturnValue({ collective: "kindling" });
    prizes.notifyWinners.mockResolvedValue(["notified"]);
    prizes.syncPrizes.mockResolvedValue(["synced"]);
    prizes[failing].mockRejectedValue(new Error("down"));

    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ voteMonth: "2026-12", status: "closed", prizes: { notified, synced } });
    expect((await db.select().from(rounds)).map((r) => r.voteMonth)).toEqual(["2026-12"]);
  });
});

describe("close-month cron across the new year", () => {
  /** A December 2026 vote cast in the last second of the year. */
  async function lastSecondDecemberVote() {
    const db = await testDb();
    const voter = await upsertUser(db, { githubId: "1", login: "voter", avatarUrl: null, githubCreatedAt: OLD });
    const res = await nominate(db, { userId: voter.id, repo: fakeRepo("spark"), now: new Date("2026-12-02T00:00:00Z") });
    if (!res.ok) throw new Error(res.reason);
    await setProjectStatus(db, res.value.project.id, "approved", new Date("2026-12-02T00:00:00Z"));
    const vote = await castVote(db, { user: voter, projectId: res.value.project.id, now: new Date("2026-12-31T23:59:59Z"), eligible: true, practice: false });
    if (!vote.ok) throw new Error(vote.reason);
    return { db, voter, projectId: res.value.project.id };
  }

  it("closes December 2026 at 00:05 UTC on 1 January 2027 and features the January 2027 Pick", async () => {
    const { db } = await lastSecondDecemberVote();
    state.db = db;
    expect((await db.select().from(votes)).map((v) => v.month)).toEqual(["2026-12"]);
    vi.useFakeTimers({ toFake: ["Date"], now: CRON_RUN });

    const res = await get();
    expect(await res.json()).toMatchObject({ voteMonth: "2026-12", status: "closed", winners: ["octo/spark"] });
    expect((await db.select().from(rounds)).map((r) => [r.voteMonth, r.month])).toEqual([["2026-12", "2027-01"]]);
    expect((await db.select().from(picks)).map((p) => [p.voteMonth, p.month, p.voteCount])).toEqual([["2026-12", "2027-01", 1]]);
    expect((await getFeaturedPicks(db, "2027-01")).map((p) => p.project.name)).toEqual(["spark"]);
  });

  it("closes November, not December, on 31 December, and January on 1 February", async () => {
    state.db = await testDb();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-31T00:05:00Z") });
    expect(await (await get()).json()).toMatchObject({ voteMonth: "2026-11" });
    vi.setSystemTime(new Date("2027-02-01T00:05:00Z"));
    expect(await (await get()).json()).toMatchObject({ voteMonth: "2027-01" });
  });

  it("stores a vote cast at 00:00 UTC on 1 January 2027 as a January 2027 vote", async () => {
    const { db, voter, projectId } = await lastSecondDecemberVote();
    const vote = await castVote(db, { user: voter, projectId, now: new Date("2027-01-01T00:00:00Z"), eligible: true, practice: false });
    expect(vote.ok).toBe(true);
    expect((await db.select().from(votes)).map((v) => v.month).sort()).toEqual(["2026-12", "2027-01"]);
  });
});
