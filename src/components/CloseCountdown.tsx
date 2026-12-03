"use client";

import { useEffect, useState } from "react";
import { countdownTo, formatCloseLocal, formatCloseUtc, formatCountdown } from "@/lib/countdown";

/**
 * Server renders the scheduled close in UTC. After mount it adds the visitor's
 * local time and a countdown that refreshes about once a minute.
 */
export function CloseCountdown({ closesAt }: { closesAt: string }) {
  const closeAt = new Date(closesAt);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="muted small close-countdown">
      Scheduled to close {formatCloseUtc(closeAt)}
      {now && (
        <>
          {" "}
          ({formatCloseLocal(closeAt)} your time). <strong>{formatCountdown(countdownTo(closeAt, now))}</strong>
        </>
      )}
    </p>
  );
}
