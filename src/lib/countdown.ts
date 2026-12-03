export type Countdown = { kind: "remaining"; days: number; hours: number; minutes: number } | { kind: "closing" };

const MINUTE = 60_000;

/** Time left until `closeAt`, or "closing" once the instant has passed. */
export function countdownTo(closeAt: Date, now: Date): Countdown {
  const ms = closeAt.getTime() - now.getTime();
  if (ms <= 0) return { kind: "closing" };
  const total = Math.floor(ms / MINUTE);
  return { kind: "remaining", days: Math.floor(total / 1440), hours: Math.floor((total % 1440) / 60), minutes: total % 60 };
}

/** "1 January 2027, 00:05 UTC": the same on server and client. */
export function formatCloseUtc(closeAt: Date): string {
  const date = closeAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const time = closeAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
  return `${date}, ${time} UTC`;
}

/** "31 Dec 2026, 8:35 PM" in the given time zone (the browser's, when omitted). */
export function formatCloseLocal(closeAt: Date, timeZone?: string): string {
  const date = closeAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone });
  const time = closeAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone });
  return `${date}, ${time}`;
}

const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function formatCountdown(countdown: Countdown): string {
  if (countdown.kind === "closing") return "Closing now";
  const { days, hours, minutes } = countdown;
  if (days === 0 && hours === 0 && minutes === 0) return "Less than a minute left";
  const bits = [];
  if (days > 0) bits.push(unit(days, "day"));
  if (days > 0 || hours > 0) bits.push(unit(hours, "hour"));
  bits.push(unit(minutes, "minute"));
  return `${bits.join(", ")} left`;
}
