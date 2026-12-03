import { describe, expect, it } from "vitest";
import { BALLOT_PATH, ballotUrl, githubSignInOptions, showBallotSignIn } from "@/lib/signin";

describe("githubSignInOptions", () => {
  it("passes no options when there is no callback URL, so the default behaviour stays", () => {
    expect(githubSignInOptions()).toBeUndefined();
  });

  it("returns the visitor to the given URL after sign-in", () => {
    expect(githubSignInOptions("/#vote")).toEqual({ callbackUrl: "/#vote" });
  });

  it("points the ballot at /#vote", () => {
    expect(BALLOT_PATH).toBe("/#vote");
  });
});

describe("showBallotSignIn", () => {
  const open = { signedIn: false, authConfigured: true, closedEarly: false };

  it("shows to a signed-out visitor when auth is configured and the month is open", () => {
    expect(showBallotSignIn(open)).toBe(true);
  });

  it("hides when signed in, when auth isn't configured, or when the month was closed early", () => {
    expect(showBallotSignIn({ ...open, signedIn: true })).toBe(false);
    expect(showBallotSignIn({ ...open, authConfigured: false })).toBe(false);
    expect(showBallotSignIn({ ...open, closedEarly: true })).toBe(false);
  });
});

describe("ballotUrl", () => {
  it("is the absolute /#vote link on the live site by default", () => {
    expect(ballotUrl({})).toBe("https://kindlingoss.org/#vote");
  });

  it("uses NEXTAUTH_URL without doubling the slash", () => {
    expect(ballotUrl({ NEXTAUTH_URL: "http://localhost:3000/" })).toBe("http://localhost:3000/#vote");
  });
});
