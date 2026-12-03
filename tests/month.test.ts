import { expect, it } from "vitest";
import { addMonths, formatMonth, monthOf, nextMonth, previousMonth, voteClosesAt, voteScheduledCloseAt } from "@/lib/month";

it("does month math in UTC", () => {
  expect(monthOf(new Date("2026-12-31T23:59:59Z"))).toBe("2026-12");
  expect(nextMonth("2026-12")).toBe("2027-01");
  expect(previousMonth("2027-01")).toBe("2026-12");
  expect(addMonths("2026-11", 14)).toBe("2028-01");
  expect(formatMonth("2026-11")).toBe("November 2026");
  expect(voteClosesAt("2026-12").toISOString()).toBe("2027-01-01T00:00:00.000Z");
});

it("keeps voteClosesAt on the 00:00 UTC boundary used for income reporting", () => {
  expect(voteClosesAt("2026-12").toISOString()).toBe("2027-01-01T00:00:00.000Z");
  expect(voteClosesAt("2026-03").toISOString()).toBe("2026-04-01T00:00:00.000Z");
});

it("schedules the close at 00:05 UTC on the 1st of the following month", () => {
  expect(voteScheduledCloseAt("2026-12").toISOString()).toBe("2027-01-01T00:05:00.000Z");
  expect(voteScheduledCloseAt("2026-03").toISOString()).toBe("2026-04-01T00:05:00.000Z");
});
