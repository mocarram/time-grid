import { APP_VERSION } from "@config/index";
import { Pill } from "@ui/ds";
import { Clock } from "lucide-react";

/** Design-system BrandHeader (design-system/components/BrandHeader). */
export function Header() {
  return (
    <header className="tg-brand mb-12">
      <div className="tg-brand__lockup">
        <span className="tg-glass-raised tg-brand__mark">
          <Clock className="tg-icon tg-icon--lg" aria-hidden="true" />
        </span>
        <span className="tg-brand__title">
          <h1 className="tg-brand__word">TimeGrid</h1>
          <Pill size="micro" className="tg-brand__version">
            <span className="sr-only">version </span>v{APP_VERSION}
          </Pill>
        </span>
      </div>
      <p className="tg-brand__tagline">Synchronize time across the globe</p>
    </header>
  );
}
