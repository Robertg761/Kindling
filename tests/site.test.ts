import { describe, expect, it } from "vitest";
import { BALLOT_PATH, CONTACT_ISSUES_URL, SHARE_DESCRIPTION, ballotUrl, contactEmail, contactLink, footerMoneyLine, siteDescription, siteUrl } from "@/lib/site";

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

describe("contactEmail", () => {
  it("is null when KINDLING_CONTACT_EMAIL is unset, blank or not an email", () => {
    expect(contactEmail({})).toBeNull();
    expect(contactEmail({ KINDLING_CONTACT_EMAIL: "   " })).toBeNull();
    expect(contactEmail({ KINDLING_CONTACT_EMAIL: "robert at example dot com" })).toBeNull();
    expect(contactEmail({ KINDLING_CONTACT_EMAIL: "hi@localhost" })).toBeNull();
  });

  it("returns the trimmed address when it looks like an email", () => {
    expect(contactEmail({ KINDLING_CONTACT_EMAIL: "  hello@kindlingoss.org " })).toBe("hello@kindlingoss.org");
  });
});

describe("contactLink", () => {
  it("points at the repo's GitHub issues when no email is set", () => {
    expect(CONTACT_ISSUES_URL).toBe("https://github.com/Robertg761/Kindling/issues");
    expect(contactLink({})).toEqual({ label: "Kindling's GitHub issues", href: CONTACT_ISSUES_URL });
  });

  it("is a mailto: link when the email is set", () => {
    expect(contactLink({ KINDLING_CONTACT_EMAIL: "hello@kindlingoss.org" })).toEqual({
      label: "hello@kindlingoss.org",
      href: "mailto:hello@kindlingoss.org",
    });
  });
});

describe("footerMoneyLine", () => {
  it("says the fiscal host application is pending until money mode is on", () => {
    expect(footerMoneyLine(false)).toBe(
      "Once our fiscal host application is approved, subscriber money will be held and paid out by Open Collective, in public. Kindling keeps 5% after fees.",
    );
  });

  it("says Open Collective holds the money once money mode is on", () => {
    expect(footerMoneyLine(true)).toBe(
      "Subscriber money is held and paid out by Open Collective, in public. Kindling keeps 5% after fees.",
    );
  });
});

describe("siteDescription", () => {
  it("does not claim payouts are live during the practice round", () => {
    expect(siteDescription(false)).toContain("applying for a fiscal host");
    expect(siteDescription(false).toLowerCase()).not.toContain("paid out in the open through open collective");
  });

  it("names Open Collective payouts once money mode is on", () => {
    expect(siteDescription(true)).toContain("paid out in the open through Open Collective");
  });
});
