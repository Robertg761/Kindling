import { expect, it } from "vitest";
import { countdownTo, formatCloseLocal, formatCloseUtc, formatCountdown } from "@/lib/countdown";

const closeAt = new Date("2027-01-01T00:00:00.000Z");
const at = (iso: string) => countdownTo(closeAt, new Date(iso));

it("counts days, hours and minutes when the close is days away", () => {
  expect(at("2026-12-29T21:55:30.000Z")).toEqual({ kind: "remaining", days: 2, hours: 2, minutes: 4 });
});

it("counts hours and minutes when the close is hours away", () => {
  expect(at("2026-12-31T20:30:00.000Z")).toEqual({ kind: "remaining", days: 0, hours: 3, minutes: 30 });
});

it("reports zero minutes under a minute", () => {
  expect(at("2026-12-31T23:59:30.000Z")).toEqual({ kind: "remaining", days: 0, hours: 0, minutes: 0 });
});

it("says closing now at the instant and after it", () => {
  expect(at("2027-01-01T00:00:00.000Z")).toEqual({ kind: "closing" });
  expect(at("2027-01-01T03:00:00.000Z")).toEqual({ kind: "closing" });
});

it("formats the scheduled close in UTC for the server render", () => {
  expect(formatCloseUtc(closeAt)).toBe("1 January 2027, 00:00 UTC");
});

it("formats the scheduled close in the visitor's time zone", () => {
  expect(formatCloseLocal(closeAt, "America/St_Johns")).toBe("31 Dec 2026, 8:30 PM");
});

it("formats the countdown without zero or negative times", () => {
  expect(formatCountdown(at("2026-12-29T21:55:30.000Z"))).toBe("2 days, 2 hours, 4 minutes left");
  expect(formatCountdown(at("2026-12-31T22:59:00.000Z"))).toBe("1 hour, 1 minute left");
  expect(formatCountdown(at("2026-12-31T23:59:30.000Z"))).toBe("Less than a minute left");
  expect(formatCountdown(at("2027-01-02T00:00:00.000Z"))).toBe("Closing now");
});
