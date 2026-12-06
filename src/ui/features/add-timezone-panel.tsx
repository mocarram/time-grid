"use client";

import { useStores } from "@app/stores/store-context";
import { LIMITS } from "@config/index";
import {
  type AbbreviationEntry,
  TIMEZONE_ABBREVIATIONS,
} from "@data/abbreviations";
import { POPULAR_CITIES, type PopularCity } from "@data/popular-cities";
import { formatOffsetGmt, offsetMinutesAt } from "@domain/timezone/offset";
import { buildTimezoneData } from "@domain/workspace/operations";
import type { CitySearchResult } from "@schemas/api";
import type { TimezoneData } from "@schemas/timezone";
import {
  EmptyState,
  Pill,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@ui/ds";
import { Check, Clock, Globe, Loader2, MapPin, Search } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

export interface AddTimezonePanelProps {
  existingTimezones: TimezoneData[];
  onAdd: (timezone: TimezoneData) => boolean;
  /** Called after a timezone was added; the dialog closes. */
  onDone: () => void;
}

type Tab = "cities" | "abbreviations";

const norm = (s: string) => s.trim().toLowerCase();
const placeKey = (kind: string, city: string, country: string) =>
  `${kind}|${norm(city)}|${norm(country)}`;

/**
 * The body of the Add Timezone dialog: tabs, search, popular cities and
 * abbreviations. Loaded on demand by AddTimezoneDialog (next/dynamic), so its
 * code and data are not part of the first page load.
 */
export default function AddTimezonePanel({
  existingTimezones,
  onAdd,
  onDone,
}: AddTimezonePanelProps) {
  const { citiesClient, timezoneClient } = useStores();
  const [tab, setTab] = useState<Tab>("cities");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CitySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  // Debounced remote search. Whether it is active is derived during render, so
  // leaving the tab or shortening the query hides stale results at once.
  const searchActive = tab === "cities" && q.length >= LIMITS.searchMinChars;
  const shownResults = searchActive ? results : [];
  const shownError = searchActive ? error : null;
  useEffect(() => {
    if (!searchActive) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setError(null);
      const result = await citiesClient.search(q, ctl.signal);
      if (ctl.signal.aborted) return;
      setIsSearching(false);
      if (result.ok) setResults(result.value);
      else if (result.error.kind !== "abort") {
        setResults([]);
        setError("Couldn't fetch cities. Try again.");
      }
    }, LIMITS.searchDebounceMs);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q, searchActive, citiesClient]);

  // Keep the search focused when the tab changes (it mounts focused).
  useEffect(() => inputRef.current?.focus(), [tab]);

  const add = (tz: TimezoneData) => {
    if (onAdd(tz)) onDone();
  };

  const addSearchResult = async (city: CitySearchResult) => {
    setIsSearching(true);
    const result = await timezoneClient.resolve(city.latitude, city.longitude);
    setIsSearching(false);
    if (!result.ok) {
      setError("Couldn't resolve that city's timezone. Try another.");
      return;
    }
    add(
      buildTimezoneData({
        city: city.city,
        country: city.country,
        timezone: result.value.timezone,
      })
    );
  };

  const popular = POPULAR_CITIES.filter(
    c => norm(c.city).includes(q) || norm(c.country).includes(q)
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
          {searchActive && isSearching ? (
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
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={
            tab === "cities" ? "Search for a city" : "Search PST, CET, IST…"
          }
          aria-label={
            tab === "cities"
              ? "Search cities"
              : "Search time zone abbreviations"
          }
        />
      </div>

      {shownError && (
        <p role="alert" className="tg-field__error m-0">
          {shownError}
        </p>
      )}

      <TabsContent value="cities" tabIndex={-1}>
        <ResultList
          label={shownResults.length > 0 ? "Search results" : "Popular cities"}
        >
          {shownResults.length > 0
            ? shownResults.map(city => (
                <ResultRow
                  key={city.id}
                  title={city.city}
                  sub={city.country}
                  added={hasCity(city.city, city.country)}
                  aside={
                    <Pill size="sm" className="capitalize">
                      {city.placeType}
                    </Pill>
                  }
                  onSelect={() => void addSearchResult(city)}
                />
              ))
            : popular.map((city: PopularCity) => (
                <ResultRow
                  key={city.slug}
                  title={city.city}
                  sub={`${city.country} · ${city.timezone}`}
                  added={hasCity(city.city, city.country)}
                  aside={
                    <Pill mono>
                      {formatOffsetGmt(offsetMinutesAt(city.timezone))}
                    </Pill>
                  }
                  onSelect={() =>
                    add(
                      buildTimezoneData({
                        city: city.city,
                        country: city.country,
                        timezone: city.timezone,
                      })
                    )
                  }
                />
              ))}
        </ResultList>
        {shownResults.length === 0 && popular.length === 0 && !isSearching && (
          <EmptyState
            icon={<Globe className="tg-icon tg-icon--xl" aria-hidden="true" />}
          >
            No cities match “{query.trim()}”. Try another spelling, or the
            country.
          </EmptyState>
        )}
      </TabsContent>

      <TabsContent value="abbreviations" tabIndex={-1}>
        <ResultList label="Time zone abbreviations">
          {abbreviations.map((abbr: AbbreviationEntry) => (
            <ResultRow
              key={abbr.slug}
              code={abbr.abbreviation}
              title={abbr.name}
              sub={`${abbr.region} · ${abbr.timezone}`}
              added={hasAbbreviation(abbr)}
              aside={
                <Pill mono>
                  {formatOffsetGmt(offsetMinutesAt(abbr.timezone))}
                </Pill>
              }
              onSelect={() =>
                add(
                  buildTimezoneData({
                    city: abbr.abbreviation,
                    country: abbr.region,
                    timezone: abbr.timezone,
                    kind: "abbreviation",
                    abbreviation: abbr.abbreviation,
                    region: abbr.region,
                  })
                )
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
      className="tg-stack m-0 h-72 list-none overflow-y-auto p-0 sm:h-80"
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
  onSelect,
}: {
  title: string;
  sub: string;
  code?: string;
  aside: ReactNode;
  added: boolean;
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
        <button type="button" className="tg-row-item" onClick={onSelect}>
          {body}
        </button>
      )}
    </li>
  );
}
