// Tokens, then the app's Tailwind (its reset included), then the design-system
// components, which must come after the reset: Tailwind's [type="button"] rule
// has the same specificity as a component class. tokens.css is generated from
// design-system/tokens.json by `npm run ds:tokens` (runs before dev/build).
import "@/design-system/tokens.css";
import "./globals.css";
import "@/design-system/components/bundle.css";

import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Providers } from "./providers";

// next/font self-hosts Inter under a generated family name; --font-inter carries
// it so the design system's --font-sans can point at it (see globals.css).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "TimeGrid - Track Time Across Timezones",
  description:
    "A beautiful world clock app to track time across different timezones with an intuitive interface.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.svg", sizes: "180x180" }],
  },
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="midnight" className={inter.variable}>
      <body className={inter.className}>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
