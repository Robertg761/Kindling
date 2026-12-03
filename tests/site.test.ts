import { describe, expect, it } from "vitest";
import { BALLOT_PATH, SHARE_DESCRIPTION, ballotUrl, siteUrl } from "@/lib/site";

describe("siteUrl", () => {
  it("falls back to kindlingoss.org", () => {
    expect(siteUrl({})).toBe("https://kindlingoss.org");
    expect(siteUrl({ NEXTAUTH_URL: "  " })).toBe("https://kindlingoss.org");
  });
  it("uses NEXTAUTH_URL with trailing slashes trimmed", () => {
    expect(siteUrl({ NEXTAUTH_URL: "https://example.com///" })).toBe("https://example.com");
    expect(siteUrl({ NEXTAUTH_URL: " http://localhost:3000 " })).toBe("http://localhost:3000");
  });
});

describe("SHARE_DESCRIPTION", () => {
  it("invites a vote on the next Pick without naming a mode", () => {
    expect(SHARE_DESCRIPTION).toMatch(/vote/i);
    expect(SHARE_DESCRIPTION).toMatch(/Pick/);
    expect(SHARE_DESCRIPTION.toLowerCase()).not.toContain("practice mode");
    expect(SHARE_DESCRIPTION.toLowerCase()).not.toContain("winner");
  });
});

describe("BALLOT_PATH", () => {
  it("points the ballot at /#vote", () => {
    expect(BALLOT_PATH).toBe("/#vote");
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
