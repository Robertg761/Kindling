"use client";

import "@fontsource-variable/big-shoulders-display";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

// Replaces the root layout when it fails, so it brings its own document and styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong | Kindling</title>
        <main className="container main">
          <div className="empty measure">
            <h1>Something went wrong</h1>
            <p>Kindling didn&apos;t load. It&apos;s usually a passing hiccup, so try again in a moment.</p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => retry()}>
                Try again
              </button>
              {/* A full page load, since the app shell itself failed. */}
              <a href="/" className="btn btn-outline">
                Back to the vote
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
