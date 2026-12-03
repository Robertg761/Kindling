import { describe, expect, it } from "vitest";
import { voteButtonLabel } from "@/lib/vote-label";

describe("voteButtonLabel", () => {
  it("says Vote when the member has no vote yet", () => {
    expect(voteButtonLabel({ hasOtherVote: false, pending: false })).toBe("Vote");
  });
  it("says Change my vote when the member's vote is on another project", () => {
    expect(voteButtonLabel({ hasOtherVote: true, pending: false })).toBe("Change my vote");
  });
  it("says what is happening while pending", () => {
    expect(voteButtonLabel({ hasOtherVote: false, pending: true })).toBe("Voting…");
    expect(voteButtonLabel({ hasOtherVote: true, pending: true })).toBe("Changing…");
  });
});
