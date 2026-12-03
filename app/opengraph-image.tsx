import { ImageResponse } from "next/og";
import { formatMonth, monthOf, nextMonth } from "@/lib/month";

// Link-preview card. No database or Open Collective: only the current date.
// The month changes, so render per request rather than once at build.
export const dynamic = "force-dynamic";
export const alt = "Kindling: vote on next month's Pick";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Palette tokens from app/globals.css, inlined because ImageResponse can't read CSS variables.
const BG = "#100c0a";
const EMBER = "#ff6b2c";
const GOLD = "#ffc46b";
const FLAME = "#f2a33a";
const TEXT = "#f4ead9";
const TEXT_2 = "#c9bba5";
const BIRCH = "#d8b98a";
const RED = "#c73a22";

function LitMatch({ height }: { height: number }) {
  return (
    <svg width={Math.round(height * 0.3)} height={height} viewBox="0 0 10 36">
      <rect x="3.5" y="12" width="3" height="24" rx="0.6" fill={BIRCH} />
      <ellipse cx="5" cy="11" rx="3.1" ry="4" fill="#3a2a22" />
      <path d="M5 0.5C6.8 3.2 8.4 5 8.4 7.3 8.4 9.4 6.9 10.8 5 10.8S1.6 9.4 1.6 7.3C1.6 5 3.2 3.2 5 0.5Z" fill={FLAME} />
      <path d="M5 4.6C5.9 6 6.6 6.9 6.6 8 6.6 9 5.9 9.7 5 9.7S3.4 9 3.4 8C3.4 6.9 4.1 6 5 4.6Z" fill="#ffe2a8" />
    </svg>
  );
}

function UnlitMatch({ height }: { height: number }) {
  return (
    <svg width={Math.round(height * 0.3)} height={height} viewBox="0 0 10 36" style={{ opacity: 0.35 }}>
      <rect x="3.5" y="12" width="3" height="24" rx="0.6" fill={BIRCH} />
      <ellipse cx="5" cy="11" rx="3.1" ry="4" fill={RED} />
    </svg>
  );
}

export default function Image() {
  const next = formatMonth(nextMonth(monthOf(new Date())));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          background: `radial-gradient(circle at 85% 95%, rgba(255,107,44,0.35), ${BG} 60%)`,
          color: TEXT,
          fontWeight: 700,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
          <LitMatch height={150} />
          <div style={{ fontSize: 150, lineHeight: 1, fontWeight: 900, color: TEXT }}>Kindling</div>
        </div>
        <div style={{ display: "flex", marginTop: 44, fontSize: 56, lineHeight: 1.1, color: GOLD }}>
          {`Vote for ${next}'s Pick`}
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 34, lineHeight: 1.3, color: TEXT_2, fontWeight: 400 }}>
          One vote a month. Open-source projects, chosen in the open.
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 44 }}>
          <LitMatch height={56} />
          <LitMatch height={56} />
          <LitMatch height={56} />
          <UnlitMatch height={56} />
          <UnlitMatch height={56} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 14, background: EMBER, display: "flex" }} />
      </div>
    ),
    { ...size },
  );
}
