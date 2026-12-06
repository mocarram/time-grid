const REPO = "https://github.com/mocarram/time-grid";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="tg-footer">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="m-0">
          © {year} TimeGrid. Synchronize time across the globe.
        </p>
        <a href={REPO} target="_blank" rel="noopener noreferrer">
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}
