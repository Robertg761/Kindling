import type { Metadata } from "next";
import Link from "next/link";
import { MIN_ACCOUNT_AGE_DAYS } from "@/lib/core";
import { BASE_PRICE_CENTS, formatUsd, OPERATOR_SHARE_PERCENT, PRIZE_CENTS } from "@/lib/money";
import { collectiveSlug, collectiveUrl } from "@/lib/opencollective";

export const metadata: Metadata = { title: "How it works" };

export default function AboutPage() {
  const collective = collectiveUrl();
  const practice = !collectiveSlug();
  return (
    <article className="prose">
      <h1>How Kindling works</h1>
      <p className="lede">
        Subscribers pay into a shared pot and vote once a month on which open-source projects should get it.{" "}
        {practice ? (
          <>
            Once our fiscal host application is approved, Open Collective will hold the money and pay the winners, so
            every dollar in and out is public.
          </>
        ) : (
          <>Open Collective holds the money and pays the winners, so every dollar in and out is public.</>
        )}
      </p>

      <h2>Every month</h2>
      <ol className="step-cards">
        <li>
          <strong>Nominate.</strong> Anyone signed in with GitHub can <Link href="/nominate">nominate</Link> up to three
          public projects a month. A project qualifies if it isn&apos;t a fork or archived, has had a push in the last 60
          days, and has funding links in its <code>.github/FUNDING.yml</code>. A person approves each one before it
          reaches the ballot.
        </li>
        {practice ? (
          <li>
            <strong>Vote.</strong> Subscriptions open soon. Until then it&apos;s a practice round: any signed-in member
            whose GitHub account is at least {MIN_ACCOUNT_AGE_DAYS} days old gets one vote a month and can change it until
            the vote closes. The most-voted project becomes the month&apos;s Pick, with no prize money. Once subscriptions
            open, only subscribers vote. Practice votes don&apos;t carry over, so you&apos;ll need to vote again then.
          </li>
        ) : (
          <li>
            <strong>Vote.</strong> Subscribers get one vote a month and can change it until the month ends. Every vote
            counts the same no matter how much you pay. Paying is also what keeps bots and vote farms out. Votes from the practice round never count toward a prize.
          </li>
        )}
        <li>
          <strong>Pick.</strong> On the 1st the vote closes. Every {formatUsd(PRIZE_CENTS)} in the pot picks one winner,
          starting from the top of the vote. So {formatUsd(PRIZE_CENTS * 3)} means three winners, and anything under{" "}
          {formatUsd(PRIZE_CENTS)} rolls over to next month. If two projects tie for the last spot, the one that reached
          its vote count first wins.
        </li>
        <li>
          <strong>Pay out.</strong>{" "}
          {practice
            ? "Once subscriptions open and our fiscal host application is approved, each winner gets an email and "
            : "Each winner gets an email and "}
          {formatUsd(PRIZE_CENTS)} through Open Collective: straight into its own collective if it has one, or as a
          payment it accepts there. It stays on Kindling&apos;s past picks. Winners sit out the next 12 months so the prize
          keeps moving around.
        </li>
      </ol>

      <h2>Where your {formatUsd(BASE_PRICE_CENTS)} goes</h2>
      <p>
        {practice
          ? "Once subscriptions open and our fiscal host application is approved, a subscription is "
          : "A subscription is "}
        {formatUsd(BASE_PRICE_CENTS)} a month (US dollars), or more if you choose. Card processing and the fiscal
        host&apos;s fee come off first, as they do for any project on Open Collective. Of what&apos;s left, Kindling
        keeps {OPERATOR_SHARE_PERCENT}% to pay for hosting, maintenance and getting the word out. It&apos;s paid as a
        public expense each month, so you can see exactly what it was. The other {100 - OPERATOR_SHARE_PERCENT}% is the
        pot.
      </p>
      <p>
        The {OPERATOR_SHARE_PERCENT}% will be reviewed once Kindling reaches 200 subscribers. Any change gets at least a
        month&apos;s notice here before it takes effect.
      </p>
      {collective && (
        <p>
          <a href={collective} target="_blank" rel="noopener noreferrer">
            See every transaction on Kindling&apos;s Open Collective page
          </a>
          .
        </p>
      )}

      <h2>Giving to a project directly</h2>
      <p>
        Every project page also has buttons straight to the project&apos;s own GitHub Sponsors, Open Collective or similar
        page. Money you give there goes to the project, not through Kindling.
      </p>

      <h2>What Kindling stores</h2>
      <p>
        Your GitHub username, avatar, numeric ID and account creation date, the Open Collective profile you link, and your
        nominations and votes. If a project becomes a Pick, the reasons voters left are shown on the site with each
        voter&apos;s GitHub username and avatar. Votes without a reason aren&apos;t shown by name.{" "}
        {practice
          ? "Kindling never sees payment details. Once our fiscal host application is approved, those stay with Open Collective."
          : "Payment details stay with Open Collective."}
      </p>
      <p>
        When you sign in, GitHub asks you to let Kindling read your email address. Kindling doesn&apos;t store it in its database. The only
        emails Kindling keeps are for contacting a Pick that won a prize: the project owner&apos;s public GitHub email, or
        one the operator adds. The <Link href="/privacy">privacy page</Link> has the details.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, a project you want taken off the ballot, or something that looks like abuse? See the{" "}
        <Link href="/contact">contact page</Link>.
      </p>
    </article>
  );
}
