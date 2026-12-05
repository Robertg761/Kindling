import type { Metadata } from "next";
import Link from "next/link";
import { MIN_ACCOUNT_AGE_DAYS, REASON_MAX } from "@/lib/core";
import { collectiveSlug } from "@/lib/opencollective";
import { contactLink } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  const contact = contactLink();
  const funded = Boolean(collectiveSlug());
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <p className="small muted">Last updated Dec 5, 2026</p>
      <p className="lede">
        Kindling keeps as little as it can. It doesn&apos;t sell your data, doesn&apos;t show ads and has no analytics or
        ad trackers.
      </p>
      <p>
        Kindling is run by Robert Gordon, an individual in Canada. It isn&apos;t a company, charity or non-profit.
      </p>

      <h2>What Kindling stores</h2>
      <ul>
        <li>
          <strong>Your GitHub account:</strong> numeric ID, username, avatar link and the date the account was created
          (votes need an account at least {MIN_ACCOUNT_AGE_DAYS} days old), plus when you first signed in.
        </li>
        <li>
          <strong>Your Open Collective profile,</strong> if you link one: its address
          (opencollective.com/your-name) and when you linked it. You can unlink it on the <Link href="/subscribe">subscribe page</Link>.
        </li>
        <li>
          <strong>Your votes:</strong> the project, the month, the reason you left (optional, up to {REASON_MAX}{" "}
          characters), when you voted, and whether it was a practice-round vote.
        </li>
        <li>
          <strong>Your nominations:</strong> which projects you nominated.
        </li>
        <li>
          <strong>Projects and results:</strong> public GitHub details of nominated projects, and each month&apos;s Picks
          and vote counts.
        </li>
        <li>
          <strong>Winner emails:</strong> for a Pick that wins a prize, an email to reach the project. That&apos;s the
          owner&apos;s public GitHub email, or one the operator adds. It&apos;s used to send the &ldquo;you won&rdquo;
          email.
        </li>
      </ul>
      <p>
        When you sign in, GitHub asks you to let Kindling read your profile and email address. Kindling doesn&apos;t
        store your email address.
      </p>

      <h2>What&apos;s public</h2>
      <p>
        Projects on the ballot, vote counts, Picks and past results are public. When a project becomes a Pick, the
        reasons voters left for it are shown on the site with each voter&apos;s GitHub username and avatar. Votes
        without a reason aren&apos;t shown by name. Who nominated a project is only shown to the operator.
      </p>

      <h2>Cookies</h2>
      <p>
        Signing in sets a signed session cookie that lasts 30 days, plus a few short-lived cookies the sign-in system
        uses to guard against forged requests and to send you back to the right page. There are no other cookies.
      </p>

      <h2>Services Kindling uses</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the site and keeps request logs. <strong>Neon</strong> hosts the database.
        </li>
        <li>
          <strong>GitHub</strong> handles sign-in and supplies project details. Avatars load from GitHub&apos;s servers.
        </li>
        <li>
          <strong>Open Collective.</strong> Kindling never sees your card or bank details.{" "}
          {funded ? (
            <>
              Open Collective holds and pays out all the money. Kindling only reads the collective&apos;s balance, its
              subscriptions and the public profile you link.
            </>
          ) : (
            <>
              Once our fiscal host application is approved, Open Collective will hold and pay out the money. Kindling
              only reads the collective&apos;s balance, its subscriptions and the public profile you link.
            </>
          )}
        </li>
        <li>
          <strong>Resend</strong> sends the &ldquo;you won&rdquo; emails.
        </li>
      </ul>

      <h2>Deleting your data</h2>
      <p>
        You can change or withdraw your vote any time before the month closes. To delete your account, ask through{" "}
        <a href={contact.href}>{contact.label}</a>. That deletes your account and all your votes. Projects you nominated
        stay on the site but are no longer linked to you, and past Picks and their vote counts stay as public results.
      </p>
      <p>
        GitHub issues are public, so don&apos;t include anything private in one. The{" "}
        <Link href="/contact">contact page</Link> has more.
      </p>

      <h2>Changes</h2>
      <p>If this page changes, the date at the top changes too.</p>
    </article>
  );
}
