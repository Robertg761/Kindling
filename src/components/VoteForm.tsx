"use client";

import { useActionState } from "react";
import { voteButtonLabel } from "@/lib/vote-label";
import { voteAction, withdrawVoteAction, type FormState } from "../../app/actions";

export function VoteForm({
  projectId,
  isMyVote,
  myReason,
  hasOtherVote = false,
}: {
  projectId: number;
  isMyVote: boolean;
  myReason?: string | null;
  hasOtherVote?: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(voteAction, null);

  if (isMyVote) {
    return (
      <div className="vote-box voted">
        <span className="your-vote">Your vote</span>
        {myReason && <span className="muted small">&ldquo;{myReason}&rdquo;</span>}
        <form action={withdrawVoteAction}>
          <button className="btn-quiet small">Remove my vote</button>
        </form>
        {/* The page revalidates after a vote and this row becomes "Your vote", so the confirmation lives here too. */}
        {state?.message && (
          <p className="notice small" role="status">
            {state.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="vote-box">
      <input type="hidden" name="projectId" value={projectId} />
      <input name="reason" className="input input-sm" placeholder="Why this one? (optional)" maxLength={140} aria-label="Why you're voting for it (optional)" />
      <button className="btn btn-primary btn-sm" disabled={pending}>
        {voteButtonLabel({ hasOtherVote, pending })}
      </button>
      {state?.error && (
        <p className="notice notice-error small" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
