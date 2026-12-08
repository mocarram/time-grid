"use client";

import { LIMITS } from "@config/index";
import {
  type AbbreviationEntry,
  TIMEZONE_ABBREVIATIONS,
} from "@data/abbreviations";
import { POPULAR_CITIES } from "@data/popular-cities";
import {
  type PlaceIndex,
  type SearchHit,
  searchPlaces,
} from "@domain/places/search";
import { runtimeZoneName } from "@domain/timezone/aliases";
import { formatOffsetGmt, offsetMinutesAt } from "@domain/timezone/offset";
import { buildTimezoneData } from "@domain/workspace/operations";
import { loadPlaces } from "@infra/places/load";
import type { TimezoneData } from "@schemas/timezone";
import {
  Button,
  EmptyState,
  Pill,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@ui/ds";
import { Check, Clock, Globe, Loader2, MapPin, Search } from "lucide-react";
import {
  type ReactNode,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export { preloadPlaces } from "@infra/places/load";

export interface AddTimezonePanelProps {
  existingTimezones: TimezoneData[];
  /** The workspace holds as many timezones as it can: say so, add nothing. */
  full?: boolean;
  onAdd: (timezone: TimezoneData) => boolean;
  /** Called after a timezone was added; the dialog closes. */
  onDone: () => void;
}

type Tab = "cities" | "abbreviations";

const norm = (s: string) => s.trim().toLowerCase();
const placeKey = (kind: string, city: string, country: string) =>
  `${kind}|${norm(city)}|${norm(country)}`;
const gmt = (zone: string) => formatOffsetGmt(offsetMinutesAt(zone));

/**
 * The body of the Add Timezone dialog: tabs, search, popular cities and
 * abbreviations. Loaded on demand by AddTimezoneDialog (next/dynamic), so its
 * code is not part of the first page load. Search runs on the device over the
 * bundled GeoNames list: nothing typed here leaves the browser.
 */
export default function AddTimezonePanel({
  existingTimezones,
  full = false,
  onAdd,
  onDone,
}: AddTimezonePanelProps) {
  const [tab, setTab] = useState<Tab>("cities");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<PlaceIndex | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadPlaces().then(
      i => !cancelled && setIndex(i),
      () => !cancelled && setLoadFailed(true)
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Keep the search focused when the tab changes (it mounts focused).
  useEffect(() => inputRef.current?.focus(), [tab]);

  // Typing stays responsive; results follow in a background render.
  const deferredQuery = useDeferredValue(query);
  const hits = useMemo(
    () =>
      index && deferredQuery.trim()
        ? searchPlaces(index, deferredQuery, LIMITS.searchResultsCap)
        : [],
    [index, deferredQuery]
  );

  const q = norm(query);
  // Same rule as the store's duplicate check (isSameLocation); the
  // auto-detected "local" reference does not count.
  const taken = new Set(
    existingTimezones
      .filter(e => e.id !== "local")
      .map(e => placeKey(e.kind, e.city, e.country))
  );
  const hasCity = (city: string, country: string) =>
    taken.has(placeKey("city", city, country));
  const hasAbbreviation = (abbr: AbbreviationEntry) =>
    taken.has(placeKey("abbreviation", abbr.abbreviation, abbr.region));

  const add = (input: Parameters<typeof buildTimezoneData>[0]) => {
    // Older browsers may only know a zone by its legacy name (Europe/Kiev).
    const zone = runtimeZoneName(input.timezone);
    if (!zone) {
      setError(
        `This browser doesn't know the time zone ${input.timezone}. Updating the browser fixes this.`
      );
      return;
    }
    setError(null);
    if (onAdd(buildTimezoneData({ ...input, timezone: zone }))) onDone();
  };

  const addHit = (hit: SearchHit) =>
    hit.kind === "place"
      ? add({
          city: hit.place.name,
          country: hit.place.country,
          timezone: hit.place.zone,
        })
      : add({ city: hit.city, country: hit.country, timezone: hit.zone });

  const abbreviationHint = TIMEZONE_ABBREVIATIONS.find(
    a => a.abbreviation.toLowerCase() === q
  );
  const abbreviations = TIMEZONE_ABBREVIATIONS.filter(
    a =>
      norm(a.abbreviation).includes(q) ||
      norm(a.name).includes(q) ||
      norm(a.region).includes(q)
  );

  return (
    <Tabs
      value={tab}
      onValueChange={t => setTab(t as Tab)}
      className="flex flex-col gap-4"
    >
      <TabsList aria-label="Search by">
        <TabsTrigger value="cities">
          <MapPin className="tg-icon" aria-hidden="true" />
          Cities
        </TabsTrigger>
        <TabsTrigger value="abbreviations" tone="abbr">
          <Clock className="tg-icon" aria-hidden="true" />
          Abbreviations
        </TabsTrigger>
      </TabsList>

      <div className="tg-search">
        <span className="tg-search__icon">
          {tab === "cities" && q && !index && !loadFailed ? (
            <Loader2 className="tg-icon animate-spin" aria-hidden="true" />
          ) : (
            <Search className="tg-icon" aria-hidden="true" />
          )}
        </span>
        <input
          ref={inputRef}
          type="search"
          className="tg-search__input"
          // Focus on open: the panel mounts when the dialog opens.
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={
            tab === "cities"
              ? "City, country or zone (Europe/Berlin)"
              : "Search PST, CET, IST…"
          }
          aria-label={
            tab === "cities"
              ? "Search cities"
              : "Search time zone abbreviations"
          }
        />
      </div>

      {full && (
        <p className="tg-field__error m-0">
          This workspace has {LIMITS.timezonesPerWorkspaceMax} timezones, the
          most it can hold. Remove one, or create another workspace, to add
          more.
        </p>
      )}
      {error && (
        <p role="alert" className="tg-field__error m-0">
          {error}
        </p>
      )}

      <TabsContent value="cities" tabIndex={-1} className="flex flex-col gap-3">
        {abbreviationHint && (
          <Button
            variant="tinted"
            tone="abbr"
            size="sm"
            className="self-start"
            onClick={() => setTab("abbreviations")}
          >
            {abbreviationHint.abbreviation} is a time zone abbreviation: show
            abbreviations
          </Button>
        )}
        {!q ? (
          <ResultList label="Popular cities">
            {POPULAR_CITIES.map(city => (
              <ResultRow
                key={city.slug}
                title={city.city}
                sub={`${city.country} · ${city.timezone}`}
                disabled={full}
                added={hasCity(city.city, city.country)}
                aside={<Pill mono>{gmt(city.timezone)}</Pill>}
                onSelect={() =>
                  add({
                    city: city.city,
                    country: city.country,
                    timezone: city.timezone,
                  })
                }
              />
            ))}
          </ResultList>
        ) : loadFailed ? (
          <EmptyState
            icon={<Globe className="tg-icon tg-icon--xl" aria-hidden="true" />}
            action={
              <Button
                size="sm"
                onClick={() => {
                  setLoadFailed(false);
                  setAttempt(n => n + 1);
                }}
              >
                Try again
              </Button>
            }
          >
            The place list didn&apos;t load. Check the connection and try again.
          </EmptyState>
        ) : !index ? (
          <p role="status" className="tg-field__hint m-0">
            Loading places…
          </p>
        ) : hits.length > 0 ? (
          <ResultList label="Search results">
            {hits.map(hit =>
              hit.kind === "place" ? (
                <ResultRow
                  key={`p|${hit.place.name}|${hit.place.countryCode}|${hit.place.region}`}
                  title={hit.place.name}
                  sub={`${hit.place.region ? `${hit.place.region}, ` : ""}${hit.place.country} · ${hit.place.zone}`}
                  disabled={full}
                added={hasCity(hit.place.name, hit.place.country)}
                  aside={<Pill mono>{gmt(hit.place.zone)}</Pill>}
                  onSelect={() => addHit(hit)}
                />
              ) : (
                <ResultRow
                  key={`z|${hit.zone}`}
                  title={hit.city}
                  sub={`${hit.country} · ${hit.zone}`}
                  disabled={full}
                added={hasCity(hit.city, hit.country)}
                  aside={<Pill mono>{gmt(hit.zone)}</Pill>}
                  onSelect={() => addHit(hit)}
                />
              )
            )}
          </ResultList>
        ) : (
          <EmptyState
            icon={<Globe className="tg-icon tg-icon--xl" aria-hidden="true" />}
          >
            No places match “{query.trim()}”. Try a larger city nearby, the
            country, or a time zone such as Europe/Berlin.
          </EmptyState>
        )}
        <p className="tg-field__hint m-0">
          Places from{" "}
          <a
            className="text-tg-accent-text"
            href="https://www.geonames.org/"
            target="_blank"
            rel="noopener noreferrer"
          >
            GeoNames
          </a>{" "}
          (CC BY 4.0).
        </p>
      </TabsContent>

      <TabsContent value="abbreviations" tabIndex={-1}>
        <ResultList label="Time zone abbreviations">
          {abbreviations.map(abbr => (
            <ResultRow
              key={abbr.slug}
              code={abbr.abbreviation}
              title={abbr.name}
              sub={`${abbr.region} · ${abbr.timezone}`}
              disabled={full}
                added={hasAbbreviation(abbr)}
              aside={<Pill mono>{gmt(abbr.timezone)}</Pill>}
              onSelect={() =>
                add({
                  city: abbr.abbreviation,
                  country: abbr.region,
                  timezone: abbr.timezone,
                  kind: "abbreviation",
                  abbreviation: abbr.abbreviation,
                  region: abbr.region,
                })
              }
            />
          ))}
        </ResultList>
        {abbreviations.length === 0 && (
          <EmptyState
            icon={<Clock className="tg-icon tg-icon--xl" aria-hidden="true" />}
          >
            No abbreviations match “{query.trim()}”. Try PST, CET or IST.
          </EmptyState>
        )}
      </TabsContent>
    </Tabs>
  );
}

function ResultList({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <ul
      aria-label={label}
      className="tg-stack tg-scroll m-0 h-64 list-none overflow-y-auto p-0 sm:h-72"
    >
      {children}
    </ul>
  );
}

/** Design-system ResultRow (design-system/components/ResultRow). */
function ResultRow({
  title,
  sub,
  code,
  aside,
  added,
  disabled = false,
  onSelect,
}: {
  title: string;
  sub: string;
  code?: string;
  aside: ReactNode;
  added: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  const body = (
    <>
      <span className="tg-stack min-w-0 gap-0.5">
        {code ? (
          <span className="tg-row gap-3">
            <span className="tg-row-item__code">{code}</span>
            <span className="tg-row-item__sub">{title}</span>
          </span>
        ) : (
          <span className="tg-row-item__title">{title}</span>
        )}
        <span className="tg-row-item__sub truncate">{sub}</span>
      </span>
      {added ? (
        <Pill tone="success">
          <Check className="tg-icon" aria-hidden="true" />
          Added
        </Pill>
      ) : (
        aside
      )}
    </>
  );
  return (
    <li>
      {added ? (
        <div className="tg-row-item" aria-disabled="true">
          {body}
        </div>
      ) : (
        <button
          type="button"
          className="tg-row-item"
          disabled={disabled}
          onClick={onSelect}
        >
          {body}
        </button>
      )}
    </li>
  );
}
