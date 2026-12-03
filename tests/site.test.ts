import { describe, expect, it } from "vitest";
import { SHARE_DESCRIPTION, siteUrl } from "@/lib/site";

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
  });
});
