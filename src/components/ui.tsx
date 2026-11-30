import Link from "next/link";
import type { FundingLink, Project } from "@/db/schema";

export function projectHref(p: { owner: string; name: string }) {
  return `/p/${encodeURIComponent(p.owner)}/${encodeURIComponent(p.name)}`;
}

/**
 * A single safety match. Lit matches strike when they first appear, then flicker.
 * `delay` (seconds) staggers the strike so a row of matches lights one by one.
 */
export function Match({ lit = false, size = 48, faded = false, delay = 0 }: { lit?: boolean; size?: number; faded?: boolean; delay?: number }) {
  const w = Math.round(size * 0.3);
  return (
    <svg className={lit ? "match-lit" : undefined} width={w} height={size} viewBox="0 0 10 36" aria-hidden="true" style={{ opacity: faded ? 0.35 : 1 }}>
      <rect x="3.5" y="12" width="3" height="24" rx="0.6" fill="var(--birch)" />
      <ellipse cx="5" cy="11" rx="3.1" ry="4" fill={lit ? "#3a2a22" : "var(--red)"} />
      {lit && (
        <g className="match-flame" style={delay ? { animationDelay: `${delay}s, ${delay + 0.7}s` } : undefined}>
          <path d="M5 0.5C6.8 3.2 8.4 5 8.4 7.3 8.4 9.4 6.9 10.8 5 10.8S1.6 9.4 1.6 7.3C1.6 5 3.2 3.2 5 0.5Z" fill="var(--flame)" />
          <path d="M5 4.6C5.9 6 6.6 6.9 6.6 8 6.6 9 5.9 9.7 5 9.7S3.4 9 3.4 8C3.4 6.9 4.1 6 5 4.6Z" fill="#ffe2a8" />
        </g>
      )}
    </svg>
  );
}

const BURST_ANGLES = [-80, -45, -15, 15, 45, 80];

/** A lit match that throws a few sparks as it strikes. Used for your own vote. */
export function StrikingMatch({ size = 48 }: { size?: number }) {
  return (
    <span className="match-burst">
      <Match lit size={size} />
      <span className="burst" aria-hidden="true">
        {BURST_ANGLES.map((deg) => (
          <span key={deg} style={{ transform: `rotate(${deg}deg)` }}>
            <i />
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Votes drawn as matches: one match per vote, up to `max`, then a count.
 * With `lit`, the last match is yours and strikes. With `allLit`, every match burns (a Pick's tally).
 */
export function Matches({
  count,
  lit = false,
  allLit = false,
  max = 10,
  size = 48,
}: {
  count: number;
  lit?: boolean;
  allLit?: boolean;
  max?: number;
  size?: number;
}) {
  const shown = Math.min(count, max);
  return (
    <span className="matches" role="img" aria-label={`${count} vote${count === 1 ? "" : "s"}${lit ? ", including yours" : ""}`}>
      {shown === 0 ? (
        <Match size={size} faded />
      ) : (
        Array.from({ length: shown }, (_, i) =>
          allLit ? (
            <Match key={i} size={size} lit delay={0.15 + i * 0.12} />
          ) : lit && i === shown - 1 ? (
            <StrikingMatch key={i} size={size} />
          ) : (
            <Match key={i} size={size} />
          ),
        )
      )}
      {count > max && <span className="more">+{count - max}</span>}
    </span>
  );
}

/** Rising sparks. Positions and timings are fixed so server and client render the same thing. */
export function Sparks({ count, slow = false }: { count: number; slow?: boolean }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const size = [3, 4, 2][i % 3];
        const duration = (slow ? 10 : 5.5) + ((i * 37) % 30) / 10;
        return (
          <span
            key={i}
            className={`spark s${(i % 3) + 1}`}
            style={{
              left: `${((i * 61) % 97) + 1.5}%`,
              bottom: slow ? `${(i * 29) % 70}%` : `${(i * 7) % 15}%`,
              width: size,
              height: size,
              animationDuration: `${duration}s`,
              animationDelay: `${-((i * 53) % 70) / 10}s`,
            }}
          />
        );
      })}
    </>
  );
}

/** Sparks drifting up the whole page, behind everything. */
export function Embers() {
  return (
    <div className="embers" aria-hidden="true">
      <Sparks count={12} slow />
    </div>
  );
}

/** Firelight and sparks behind a Pick. */
export function Firelight({ sparks = 16 }: { sparks?: number }) {
  return (
    <div className="matchbook-fire" aria-hidden="true">
      <span className="glow" style={{ left: "-12%", bottom: "-55%", width: "75%", height: "95%", background: "radial-gradient(closest-side, rgba(255,90,25,0.5), rgba(255,90,25,0))" }} />
      <span className="glow" style={{ right: "-8%", bottom: "-60%", width: "60%", height: "90%", background: "radial-gradient(closest-side, rgba(255,170,60,0.32), rgba(255,170,60,0))", animationDelay: "-1.4s" }} />
      <Sparks count={sparks} />
    </div>
  );
}

/** Stars, language and last push as big figures. */
export function ProjectStats({ project }: { project: Project }) {
  return (
    <dl className="stats">
      <div className="stat stat-stars">
        <svg className="twinkle" width="36" height="36" viewBox="0 0 24 24" fill="rgba(255,196,107,0.2)" stroke="var(--gold)" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2-4.6-4.4 6.3-.9L12 2.8z" />
        </svg>
        <div className="stat-text">
          <dt>GitHub stars</dt>
          <dd>{project.stars.toLocaleString("en-US")}</dd>
        </div>
      </div>
      {project.language && (
        <div className="stat">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
          </svg>
          <div className="stat-text">
            <dt>Language</dt>
            <dd>{project.language}</dd>
          </div>
        </div>
      )}
      <div className="stat">
        <span className="pulse" aria-hidden="true" />
        <div className="stat-text">
          <dt>Last push</dt>
          <dd>{timeAgo(project.lastPushAt)}</dd>
        </div>
      </div>
    </dl>
  );
}

export function Wordmark() {
  return (
    <>
      <Match lit size={30} /> Kindling
    </>
  );
}

export function Avatar({ owner, size = 48, round = false }: { owner: string; size?: number; round?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`avatar${round ? " avatar-round" : ""}`}
      src={`https://github.com/${encodeURIComponent(owner)}.png?size=${size * 2}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
    />
  );
}

/** Button text says what happens on the other side. */
function fundingText(link: FundingLink) {
  switch (link.platform) {
    case "github":
      return "Sponsor on GitHub";
    case "open_collective":
      return "Back on Open Collective";
    case "ko_fi":
      return "Support on Ko-fi";
    case "liberapay":
      return "Donate on Liberapay";
    case "buy_me_a_coffee":
      return "Buy them a coffee";
    case "polar":
      return "Fund on Polar";
    case "patreon":
      return "Join on Patreon";
    case "custom":
      return `Donate at ${link.label}`;
    default:
      return `Support on ${link.label}`;
  }
}

export function FundingButtons({ links, size = "md", quiet = false }: { links: FundingLink[]; size?: "sm" | "md" | "lg"; quiet?: boolean }) {
  if (!links.length) return null;
  const sizeClass = size === "lg" ? " btn-lg" : size === "sm" ? " btn-sm" : "";
  return (
    <div className="funding">
      {links.map((link, i) => (
        <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className={`btn ${i === 0 && !quiet ? "btn-primary" : "btn-outline"}${sizeClass}`}>
          {fundingText(link)}
        </a>
      ))}
    </div>
  );
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function timeAgo(date: Date | null, now = new Date()) {
  if (!date) return "a while ago";
  const days = Math.round((date.getTime() - now.getTime()) / 86_400_000);
  if (Math.abs(days) < 1) return "today";
  if (Math.abs(days) < 31) return relative.format(days, "day");
  return relative.format(Math.round(days / 30), "month");
}

export function projectMeta(project: Project) {
  const parts = [`${project.stars.toLocaleString("en-US")} stars`];
  if (project.language) parts.push(project.language);
  parts.push(`pushed ${timeAgo(project.lastPushAt)}`);
  return parts.join(", ");
}

export function EntryName({ project, as: Tag = "h3" }: { project: Project; as?: "h2" | "h3" }) {
  return (
    <Tag className="entry-name">
      <Link href={projectHref(project)}>
        <span className="owner">{project.owner}/</span>
        <wbr />
        {project.name}
      </Link>
    </Tag>
  );
}

export function SetupNotice() {
  return (
    <div className="panel">
      <h2>Almost there</h2>
      <p>
        Kindling needs its environment variables before it can show projects. Copy <code>.env.example</code> to{" "}
        <code>.env.local</code>, fill it in, then run <code>npm run db:migrate</code>.
      </p>
    </div>
  );
}
