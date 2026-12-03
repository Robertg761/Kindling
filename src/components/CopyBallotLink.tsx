"use client";

import { useEffect, useRef, useState } from "react";

/** Copies the absolute ballot link. If the browser blocks the clipboard, shows the link selected so it can be copied by hand. */
export function CopyBallotLink({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state === "manual") input.current?.select();
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("manual");
    }
  }

  return (
    <div className="copy-link">
      <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
        Copy ballot link
      </button>
      <span className="muted small" role="status">
        {state === "copied" ? "Copied" : ""}
      </span>
      {state === "manual" && (
        <input ref={input} className="copy-link-url" readOnly value={url} aria-label="Ballot link" onFocus={(e) => e.currentTarget.select()} />
      )}
    </div>
  );
}
