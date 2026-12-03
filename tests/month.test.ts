import { expect, it } from "vitest";
import { addMonths, formatMonth, monthOf, nextMonth, previousMonth, voteClosesAt } from "@/lib/month";

it("does month math in UTC", () => {
  expect(monthOf(new Date("2026-12-31T23:59:59Z"))).toBe("2026-12");
  expect(nextMonth("2026-12")).toBe("2027-01");
  expect(previousMonth("2027-01")).toBe("2026-12");
  expect(addMonths("2026-11", 14)).toBe("2028-01");
  expect(formatMonth("2026-11")).toBe("November 2026");
  expect(voteClosesAt("2026-12").toISOString()).toBe("2027-01-01T00:00:00.000Z");
});

it("keeps voteClosesAt on the 00:00 UTC boundary used for income reporting and the ballot countdown", () => {
  expect(voteClosesAt("2026-12").toISOString()).toBe("2027-01-01T00:00:00.000Z");
  expect(voteClosesAt("2026-03").toISOString()).toBe("2026-04-01T00:00:00.000Z");
});

it("rolls the vote over to January 2027 at 00:00 UTC on 1 January", () => {
  const lastSecond = new Date("2026-12-31T23:59:59Z");
  const newYear = new Date("2027-01-01T00:00:00Z");
  const cronRun = new Date("2027-01-01T00:05:00Z");
  // The ballot heading names the month the vote picks for, and the countdown targets its close.
  expect(formatMonth(nextMonth(monthOf(lastSecond)))).toBe("January 2027");
  expect(voteClosesAt(monthOf(lastSecond)).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  expect(formatMonth(nextMonth(monthOf(newYear)))).toBe("February 2027");
  expect(voteClosesAt(monthOf(newYear)).toISOString()).toBe("2027-02-01T00:00:00.000Z");
  // The cron closes the month that just ended.
  expect(previousMonth(monthOf(cronRun))).toBe("2026-12");
  expect(previousMonth(monthOf(new Date("2026-12-31T00:05:00Z")))).toBe("2026-11");
});
