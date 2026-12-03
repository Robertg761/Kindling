// Button text for a ballot row's vote form. A member has one vote a month, so
// when they already voted for another project the button moves that vote.
export function voteButtonLabel({ hasOtherVote, pending }: { hasOtherVote: boolean; pending: boolean }): string {
  if (hasOtherVote) return pending ? "Changing…" : "Change my vote";
  return pending ? "Voting…" : "Vote";
}
