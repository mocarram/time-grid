import { Footer } from "@ui/features/footer";
import { Header } from "@ui/features/header";
import { WorldClockSkeleton } from "@ui/features/skeleton";
import { WorldClock } from "@ui/features/world-clock";
import { Suspense } from "react";

// A Server Component: the background, header and footer are in the HTML, so
// they paint (and the heading counts for LCP) before any JavaScript runs.
// Only <WorldClock /> is a client component.
export default function Page() {
  return (
    <div className="flex min-h-screen flex-col overflow-hidden">
      <div
        className="absolute inset-0 bg-linear-to-br from-slate-900 via-blue-900/20 to-slate-900"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_50%)]"
        aria-hidden="true"
      />
      {/* No z-index here: one would make <main> a stacking context, and the
          footer (z-10, later in the page) would then cover the floating
          buttons rendered inside it. */}
      <main className="relative flex flex-1 flex-col">
        <div className="container mx-auto max-w-5xl flex-1 px-6 py-12">
          <Header />
          {/* useSearchParams (share links) needs a Suspense boundary. */}
          <Suspense fallback={<WorldClockSkeleton />}>
            <WorldClock />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
