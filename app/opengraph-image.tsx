import { ImageResponse } from "next/og";

// The card link previews show (Slack, iMessage, LinkedIn, X). Built once at
// build time from the design system's colours.
export const alt = "TimeGrid: time across your team's cities";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0f172a";
const CARD = "rgba(255,255,255,0.06)";
const BORDER = "rgba(255,255,255,0.12)";
const WORK = "rgba(190,242,100,0.75)";
const AWAKE = "rgba(96,165,250,0.40)";
const NIGHT = "rgba(255,255,255,0.08)";

const CITIES: [string, string, string, string][] = [
  ["Dhaka", "3:00 PM", "Working", WORK],
  ["Berlin", "10:00 AM", "Working", WORK],
  ["New York", "4:00 AM", "Night", NIGHT],
];

// Hours of a Dhaka day for the strip: night, awake, working.
const hours = Array.from({ length: 24 }, (_, h) =>
  h >= 9 && h < 17 ? WORK : h >= 7 && h < 22 ? AWAKE : NIGHT
);

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: `radial-gradient(circle at 20% 0%, #1e3a8a 0%, ${NAVY} 55%)`,
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 24,
            border: `2px solid ${BORDER}`,
            background: CARD,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="56"
            height="56"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 300, letterSpacing: -2 }}>
            TimeGrid
          </div>
          <div style={{ fontSize: 34, color: "#cbd5e1" }}>
            Time across your team&apos;s cities
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 24 }}>
        {CITIES.map(([city, time, status, tone]) => (
          <div
            key={city}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              padding: "26px 30px",
              borderRadius: 24,
              border: `2px solid ${BORDER}`,
              background: CARD,
            }}
          >
            <div style={{ fontSize: 30, color: "#e2e8f0" }}>{city}</div>
            <div style={{ fontSize: 56, fontWeight: 300 }}>{time}</div>
            <div style={{ display: "flex" }}>
              <div
                style={{
                  fontSize: 22,
                  padding: "4px 16px",
                  borderRadius: 999,
                  background: tone,
                  color: tone === WORK ? NAVY : "#e2e8f0",
                }}
              >
                {status}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6 }}>
        {hours.map((c, i) => (
          <div
            key={i}
            style={{ flex: 1, height: 22, borderRadius: 6, background: c }}
          />
        ))}
      </div>
    </div>,
    size
  );
}
