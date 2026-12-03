"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="empty measure">
      <h1>Something went wrong</h1>
      <p>This page didn&apos;t load. It&apos;s usually a passing hiccup, so try again in a moment.</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className="btn btn-outline">
          Back to the vote
        </Link>
      </div>
    </div>
  );
}
