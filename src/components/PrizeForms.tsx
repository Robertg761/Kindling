"use client";

import { useActionState } from "react";
import { sendPrizeAction, setPrizeEmailAction, type FormState } from "../../app/actions";

export function SendPrizeForm({ pickId, label, confirmText }: { pickId: number; label: string; confirmText: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendPrizeAction, null);
  return (
    <form
      action={action}
      className="stack"
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <input type="hidden" name="pickId" value={pickId} />
      <div>
        <button className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Sending…" : label}
        </button>
      </div>
      {state?.error && <p className="notice notice-error small">{state.error}</p>}
      {state?.message && <p className="notice small">{state.message}</p>}
    </form>
  );
}

export function PrizeEmailForm({ pickId, current }: { pickId: number; current: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPrizeEmailAction, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="pickId" value={pickId} />
      <div className="row">
        <input name="email" type="email" required placeholder="maintainer@example.com" defaultValue={current ?? ""} aria-label="Winner's email" />
        <button className="btn btn-outline btn-sm" disabled={pending}>
          {pending ? "Saving…" : "Save email"}
        </button>
      </div>
      {state?.error && <p className="notice notice-error small">{state.error}</p>}
      {state?.message && <p className="notice small">{state.message}</p>}
    </form>
  );
}
