import type { Metadata } from "next";
import { CONTACT_ISSUES_URL, contactEmail } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const email = contactEmail();
  return (
    <article className="prose">
      <h1>Contact</h1>
      <p className="lede">Kindling is run by one person, Robert Gordon. The best way to reach him is a GitHub issue.</p>
      <p>
        <a href={CONTACT_ISSUES_URL} target="_blank" rel="noopener noreferrer">
          Open an issue on Kindling&apos;s GitHub repo
        </a>{" "}
        for:
      </p>
      <ul>
        <li>questions about Kindling or a vote</li>
        <li>taking your project off the ballot</li>
        <li>deleting your Kindling account and data</li>
        <li>reporting abuse, like bots or bought votes</li>
      </ul>
      <p>
        GitHub issues are public, so don&apos;t put anything private in one.
        {email ? (
          <>
            {" "}
            For anything private, email <a href={`mailto:${email}`}>{email}</a>.
          </>
        ) : (
          " Say what you need and Robert will find a private way to follow up."
        )}
      </p>
    </article>
  );
}
