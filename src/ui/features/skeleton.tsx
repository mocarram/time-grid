/**
 * Placeholder for the interactive part of the page while it hydrates. It keeps
 * the real layout (controls row, reference card) so nothing jumps when the app
 * arrives; the header and footer around it are already server-rendered.
 * Styles: design-system Skeleton (tg-skeleton) on card glass.
 */
export function WorldClockSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading your timezones">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:justify-between">
        <span className="tg-skeleton block h-12 w-full sm:w-[200px]" />
        <span className="tg-skeleton block h-12 w-full sm:w-[232px]" />
      </div>
      <div className="tg-glass-card mb-8 flex min-h-[264px] flex-col gap-3 p-6">
        <span className="tg-skeleton block h-6 w-24" />
        <span className="tg-skeleton block h-6 w-72 max-w-full" />
        <span className="tg-skeleton block h-10 w-40" />
        <span className="tg-skeleton mt-6 block h-2 w-full" />
      </div>
    </div>
  );
}
