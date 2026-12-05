import type { Metadata } from "next";
import Link from "next/link";
import { MIN_ACCOUNT_AGE_DAYS, WINNER_COOLDOWN_MONTHS } from "@/lib/core";
import { BASE_PRICE_CENTS, formatUsd, PRIZE_CENTS } from "@/lib/money";
import { collectiveSlug } from "@/lib/opencollective";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  const funded = Boolean(collectiveSlug());
  return (
    <article className="prose">
      <h1>Terms</h1>
      <p className="small muted">Last updated Dec 5, 2026</p>
      <p className="lede">
        By using Kindling you agree to these terms. Kindling is run by Robert Gordon, an individual in Canada.
      </p>

      <h2>Voting</h2>
      <ul>
        <li>Each member gets one vote a month and can change it until the vote closes on the 1st.</li>
        <li>
          Until subscriptions open, each month is a practice round: any signed-in member whose GitHub account is at least{" "}
          {MIN_ACCOUNT_AGE_DAYS} days old can vote, and the most-voted project becomes the month&apos;s Pick with no
          prize money.
        </li>
        <li>
          Once subscriptions open, only subscribers vote: members who link an Open Collective profile with an active
          subscription of at least {formatUsd(BASE_PRICE_CENTS)} a month. Practice-round votes never count toward a
          paid Pick.
        </li>
        <li>
          Every {formatUsd(PRIZE_CENTS)} in the pot makes one Pick, taken from the top of the vote. A project that wins a
          prize sits out the next {WINNER_COOLDOWN_MONTHS} months.
        </li>
      </ul>

      <h2>No guarantees</h2>
      <p>
        Kindling doesn&apos;t promise any payout, any size of pot, or that a given project will win. There are no prizes
        during the practice round.{" "}
        {funded
          ? "Prizes are paid through Open Collective and depend on it and on the winner accepting."
          : "Once our fiscal host application is approved, prizes will be paid through Open Collective and will depend on it and on the winner accepting."}
      </p>

      <h2>Fair use</h2>
      <p>
        One account per person. No bots, scripts, vote farming, or bought or traded votes. Kindling can void votes,
        remove nominations and block accounts that break these rules.
      </p>

      <h2>Project owners</h2>
      <p>
        If you own a project and don&apos;t want it on Kindling, ask through the <Link href="/contact">contact page</Link>{" "}
        and it will be taken off the ballot.
      </p>

      <h2>Payments</h2>
      <p>
        Kindling doesn&apos;t take payments
        {funded
          ? ". Subscriptions, refunds and prize payouts all go through Open Collective and its fiscal host, under "
          : ", and nothing on the site collects money today. Once our fiscal host application is approved, subscriptions, refunds and prize payouts will all go through Open Collective and its fiscal host, under "}
        <a href="https://opencollective.com/tos" target="_blank" rel="noopener noreferrer">
          Open Collective&apos;s terms
        </a>
        .
      </p>

      <h2>The site</h2>
      <p>
        Kindling is provided as is, without warranties. It may change, pause or stop, and these terms may change. If
        they do, the date at the top changes too. Kindling isn&apos;t affiliated with GitHub, Open Collective or any
        project listed on it.
      </p>

      <p>
        Questions? See the <Link href="/contact">contact page</Link>.
      </p>
    </article>
  );
}
