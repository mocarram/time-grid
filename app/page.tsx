import { authConfigured } from "@infra/auth/config";
import { Footer } from "@ui/features/footer";
import { Header } from "@ui/features/header";
import { WorldClockSkeleton } from "@ui/features/skeleton";
import { WorldClock } from "@ui/features/world-clock";
import { Suspense } from "react";

// A Server Component: the header and footer are in the HTML, so they paint
// (and the heading counts for LCP) before any JavaScript runs. Only
// <WorldClock /> is a client component. The background is the body's
// (.tg-page in the design system).
export default function Page() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      {/* No z-index here: one would make <main> a stacking context, and the
          footer, later in the page, would then cover the floating buttons
          rendered inside it. */}
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <Header />
          {/* useSearchParams (share links) needs a Suspense boundary. */}
          <Suspense fallback={<WorldClockSkeleton />}>
            {/* Read at build time: this page is static. */}
            <WorldClock signIn={authConfigured()} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
