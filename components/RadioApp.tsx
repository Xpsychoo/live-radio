"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Country, Station, StationsResponse } from "@/lib/types";
import { flagEmoji } from "@/lib/format";
import { LIST_PAGE_SIZE, SEO_GENRES, genreName, listingCopy, listingPath } from "@/lib/seo";
import { useLocalStorage } from "./useLocalStorage";
import { usePlayer } from "./usePlayer";
import StationCard from "./StationCard";
import PlayerBar from "./PlayerBar";
import NowPlaying from "./NowPlaying";
import CountryPicker, { countryName } from "./CountryPicker";
import { DiceIcon, SearchIcon } from "./icons";
import { useSleepTimer } from "./useSleepTimer";
import SiteFooter from "./SiteFooter";
import EmptyState from "./EmptyState";

const GENRES = [
  "pop", "news", "rock", "jazz", "classical", "bollywood", "talk", "electronic",
  "hiphop", "lofi", "devotional", "sports", "chillout", "oldies", "country",
];
/** Countries linked from the "Browse" section (most stations first). */
const BROWSE_COUNTRIES = [
  "US", "GB", "IN", "DE", "FR", "ES", "IT", "BR", "CA", "AU",
  "MX", "NL", "RU", "PL", "TR", "AR", "PK", "ZA", "JP", "AE",
];
const PAGE_SIZE = LIST_PAGE_SIZE;
/** Auto-skip gives up after this many unavailable stations in a row. */
const MAX_AUTO_SKIPS = 5;
const SKIP_COUNTDOWN = 3;
const LOAD_ERROR = "Couldn't load stations. Check your connection and try again.";

type Tab = "discover" | "favorites" | "recent";
type Sort = "votes" | "clickcount";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

interface Props {
  /** Set by a shared /station/<id> link; opens it in the full-screen player. */
  initialStation?: Station;
  /** Server-rendered heading (station pages). Listing pages derive theirs from the filters. */
  heading?: { h1: string; intro: string };
  /** First page of stations, rendered on the server so search engines see them. */
  initial?: StationsResponse;
  /** Landing pages (/radio/india, /genre/jazz): these filters win over the saved ones. */
  initialFilter?: { country?: string; genre?: string };
}

const filterKey = (search: string, country: string, genre: string, sort: string) =>
  [search, country, genre, sort].join("|");

export default function RadioApp({ initialStation, heading, initial, initialFilter }: Props = {}) {
  // Everything the listener picks is remembered for their next visit.
  const [tab, setTab] = useLocalStorage<Tab>("radio:tab", "discover");
  const [query, setQuery] = useLocalStorage("radio:query", "");
  const [search, setSearch] = useState("");
  const [country, setCountryValue] = useLocalStorage("radio:country", initialFilter?.country ?? "");
  const [genre, setGenre] = useLocalStorage("radio:genre", initialFilter?.genre ?? "");
  const [sort, setSort] = useLocalStorage<Sort>("radio:sort", "votes");
  const [recentCountries, setRecentCountries] = useLocalStorage<string[]>("radio:recent-countries", []);
  const [detected, setDetected] = useState<string | null>(null);
  // Read once, before any storage is written: no saved country means a first visit.
  const [firstVisit] = useState(() => typeof window !== "undefined" && localStorage.getItem("radio:country") === null);
  // False until saved settings are loaded, so the first station fetch uses them.
  const [hydrated, setHydrated] = useState(false);
  const [countries, setCountries] = useState<Country[]>([]);
  const [stations, setStations] = useState<Station[]>(initial?.stations ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(initial?.rawCount === PAGE_SIZE);
  const [reloadKey, setReloadKey] = useState(0);
  const nextOffset = useRef(initial ? PAGE_SIZE : 0);
  // The filters the server-rendered stations were fetched with; the first fetch is skipped if they still apply.
  const ssrKey = useRef(
    initial ? filterKey("", initialFilter?.country ?? "", initialFilter?.genre ?? "", "votes") : null,
  );
  const moreAbort = useRef<AbortController | null>(null);
  const [favorites, setFavorites] = useLocalStorage<Station[]>("radio:favorites", []);
  const [recent, setRecent] = useLocalStorage<Station[]>("radio:recent", []);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

  useEffect(() => {
    const urlQuery = new URLSearchParams(location.search).get("q")?.trim();
    if (initialFilter || urlQuery) {
      // A landing page or a search from Google: show exactly that, not the saved filters.
      setTab("discover");
      setCountryValue(initialFilter?.country ?? "");
      setGenre(initialFilter?.genre ?? "");
      setQuery(urlQuery ?? "");
      setSearch(urlQuery ?? "");
      setHydrated(true);
    } else {
      try {
        setSearch(String(JSON.parse(localStorage.getItem("radio:query") ?? '""')).trim());
      } catch {
        // Ignore a corrupt saved query.
      }
      if (!firstVisit) setHydrated(true);
    }
    fetch("/api/geo", { signal: AbortSignal.timeout(2500) })
      .then((r) => (r.ok ? (r.json() as Promise<{ country: string | null }>) : null))
      .catch(() => null)
      .then((d) => {
        const code = d?.country ?? null;
        setDetected(code);
        if (initialFilter || urlQuery || !firstVisit) return;
        // First visit: start with stations from the listener's own country.
        if (code) setCountryValue(code);
        setHydrated(true);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setCountry = (code: string) => {
    setCountryValue(code);
    if (code) setRecentCountries((prev) => [code, ...prev.filter((c) => c !== code)].slice(0, 5));
  };

  // The queue: a snapshot of the list the station was started from, which next/previous
  // step through and the full-screen player lists.
  const [queue, setQueue] = useState<{ list: Station[]; label: string }>({ list: [], label: "" });
  const queueRef = useRef(queue);
  const stepRef = useRef<(dir: 1 | -1) => void>(() => {});
  const [expanded, setExpanded] = useState(false);
  const player = usePlayer({
    onNext: () => stepRef.current(1),
    onPrev: () => stepRef.current(-1),
  });

  const visible = tab === "discover" ? stations : tab === "favorites" ? favorites : recent;
  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const visibleLabel =
    tab === "favorites"
      ? "Favorites"
      : tab === "recent"
        ? "Recently played"
        : ["Discover", genre && genre[0].toUpperCase() + genre.slice(1), search && `“${search}”`, country && countryName(country)]
            .filter(Boolean)
            .join(" · ");

  const play = (s: Station, list: Station[] = visible, label: string = visibleLabel) => {
    const current = player.station?.id === s.id;
    if (current && (player.status === "playing" || player.status === "loading")) {
      player.toggle();
      return;
    }
    const q = { list, label };
    queueRef.current = q;
    setQueue(q);
    void player.start(s);
    if (!current) {
      setRecent((prev) => [s, ...prev.filter((x) => x.id !== s.id)].slice(0, 30));
      fetch(`/api/click/${s.id}`, { method: "POST", keepalive: true }).catch(() => {});
    }
  };

  useEffect(() => {
    stepRef.current = (dir) => {
      const { list, label } = queueRef.current;
      const cur = player.station;
      if (!cur || list.length === 0) return;
      const i = list.findIndex((x) => x.id === cur.id);
      // Skip stations that already failed this session (unless every one has).
      for (let k = 1; k <= list.length; k++) {
        const next = list[(((i + dir * k) % list.length) + list.length) % list.length];
        if (next.id === cur.id) break;
        if (!failedRef.current.has(next.id) || k === list.length - 1) {
          play(next, list, label);
          return;
        }
      }
    };
  });

  // ── Auto-skip: when a station is unavailable, count down and move to the next one.
  const failedRef = useRef(new Set<string>());
  const autoSkipsRef = useRef(0);
  const [skipIn, setSkipIn] = useState<number | null>(null);

  useEffect(() => {
    const st = player.station;
    if (player.status === "playing" && st) {
      failedRef.current.delete(st.id);
      autoSkipsRef.current = 0;
    }
    if (player.status !== "error" || !st) {
      setSkipIn(null);
      return;
    }
    failedRef.current.add(st.id);
    const others = queueRef.current.list.some((x) => !failedRef.current.has(x.id));
    setSkipIn(others && autoSkipsRef.current < MAX_AUTO_SKIPS ? SKIP_COUNTDOWN : null);
  }, [player.status, player.station]);

  useEffect(() => {
    if (skipIn === null) return;
    if (skipIn === 0) {
      autoSkipsRef.current++;
      setSkipIn(null);
      stepRef.current(1);
      return;
    }
    const t = setTimeout(() => setSkipIn((n) => (n === null ? null : n - 1)), 1000);
    return () => clearTimeout(t);
  }, [skipIn]);

  const retry = () => {
    autoSkipsRef.current = 0;
    if (player.station) failedRef.current.delete(player.station.id);
    player.retry();
  };

  // ── Sleep timer
  const sleep = useSleepTimer({ pause: player.pause, setFade: player.setFade });

  // ── Surprise me: a random pick from the 100 best-rated stations for the current country/genre.
  // (The directory caches its own "random" order, so repeated requests return the same stations.)
  const [surprising, setSurprising] = useState(false);
  const surprise = async () => {
    if (surprising) return;
    setSurprising(true);
    try {
      const p = new URLSearchParams({ order: "votes", limit: "100" });
      if (country) p.set("country", country);
      if (genre) p.set("tag", genre);
      const res = await fetch(`/api/stations?${p}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as StationsResponse;
      const shuffled = d.stations
        .map((x) => ({ x, r: Math.random() }))
        .sort((a, b) => a.r - b.r)
        .map(({ x }) => x)
        .filter((x) => !failedRef.current.has(x.id));
      // Prefer something new: not playing now and not among the last 10 played.
      const skip = new Set([player.station?.id, ...recent.slice(0, 10).map((x) => x.id)]);
      const pick = shuffled.find((x) => !skip.has(x.id)) ?? shuffled[0];
      if (!pick) {
        setError("Nothing to surprise you with here. Try another genre or country.");
        return;
      }
      const label = ["Surprise mix 🎲", genre && genre[0].toUpperCase() + genre.slice(1), country && countryName(country)]
        .filter(Boolean)
        .join(" · ");
      play(pick, [pick, ...shuffled.filter((x) => x.id !== pick.id)], label);
      setExpanded(true);
    } catch {
      setError(LOAD_ERROR);
    } finally {
      setSurprising(false);
    }
  };

  // Reopening the app shows the last station in the player, ready to resume.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (!hydrated || restoredRef.current) return;
    restoredRef.current = true;
    if (player.station) return;
    if (initialStation) {
      // Shared link: show the station full screen, ready to play (browsers block autoplay).
      player.restore(initialStation);
      const q = { list: [initialStation, ...recent.filter((s) => s.id !== initialStation.id)], label: "Shared with you" };
      queueRef.current = q;
      setQueue(q);
      setExpanded(true);
      return;
    }
    const last = recent[0];
    if (!last) return;
    player.restore(last);
    const q = { list: recent, label: "Recently played" };
    queueRef.current = q;
    setQueue(q);
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleFavorite = useCallback(
    (s: Station) =>
      setFavorites((prev) => (prev.some((f) => f.id === s.id) ? prev.filter((f) => f.id !== s.id) : [s, ...prev])),
    [setFavorites],
  );

  // Debounce typing into the search box.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    fetch("/api/countries")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { countries: Country[] }) => setCountries(d.countries))
      .catch(() => {});
  }, []);

  const fetchPage = useCallback(
    async (offset: number, signal: AbortSignal): Promise<StationsResponse> => {
      const p = new URLSearchParams({ offset: String(offset), limit: String(PAGE_SIZE), order: sort });
      if (search) p.set("q", search);
      if (country) p.set("country", country);
      if (genre) p.set("tag", genre);
      const res = await fetch(`/api/stations?${p}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as StationsResponse;
    },
    [search, country, genre, sort],
  );

  // Reload the first page whenever a filter changes.
  useEffect(() => {
    if (!hydrated) return;
    const key = filterKey(search, country, genre, sort);
    const ssr = ssrKey.current;
    ssrKey.current = null;
    if (ssr !== null && ssr === key) return; // The server already rendered this list.
    moreAbort.current?.abort();
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    setStations([]);
    setHasMore(false);
    fetchPage(0, ac.signal)
      .then((d) => {
        setStations(d.stations);
        setHasMore(d.rawCount === PAGE_SIZE);
        nextOffset.current = PAGE_SIZE;
      })
      .catch(() => {
        if (!ac.signal.aborted) setError(LOAD_ERROR);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [fetchPage, reloadKey, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // The address bar follows the filters (/radio/india/jazz), so any view can be shared or bookmarked.
  // On a shared station link it stays put until the listener changes a filter.
  const hydratedFilter = useRef<string | null>(null);
  const [filtersTouched, setFiltersTouched] = useState(false);
  useEffect(() => {
    if (!hydrated) return;
    const key = `${country}|${genre}`;
    if (hydratedFilter.current === null) hydratedFilter.current = key;
    const touched = filtersTouched || key !== hydratedFilter.current;
    if (touched !== filtersTouched) setFiltersTouched(touched);
    if (initialStation && !touched) return;
    const path = listingPath(country, genre);
    if (location.pathname !== path) history.replaceState(history.state, "", path);
  }, [country, genre, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = async () => {
    const ac = new AbortController();
    moreAbort.current = ac;
    setLoading(true);
    setError(null);
    try {
      const d = await fetchPage(nextOffset.current, ac.signal);
      nextOffset.current += PAGE_SIZE;
      setStations((prev) => {
        const seen = new Set(prev.map((s) => s.id));
        return [...prev, ...d.stations.filter((s) => !seen.has(s.id))];
      });
      setHasMore(d.rawCount === PAGE_SIZE);
    } catch {
      if (!ac.signal.aborted) setError(LOAD_ERROR);
    } finally {
      if (!ac.signal.aborted) setLoading(false);
    }
  };

  // Space bar toggles playback (outside form fields).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.code !== "Space" || t.closest("input, select, textarea, button")) return;
      e.preventDefault();
      player.toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [player.toggle]); // eslint-disable-line react-hooks/exhaustive-deps

  const genreInfo = genre ? { tag: genre, name: genreName(genre) } : null;
  const copy = heading && !filtersTouched ? heading : listingCopy(country ? { code: country } : null, genreInfo);

  // The tab shows what's playing; otherwise the page's own title (as served, or for the current filters).
  // (Next.js can write its own <title> after hydration, so keep ours in place when that happens.)
  const serverTitle = useRef("");
  const wantedTitle = useRef("");
  useEffect(() => {
    if (!serverTitle.current) serverTitle.current = document.title;
    const base =
      filtersTouched || (!heading && !initialFilter && hydrated && (country || genre))
        ? listingCopy(country ? { code: country } : null, genreInfo).title
        : serverTitle.current;
    wantedTitle.current =
      player.station && player.status === "playing" ? `▶ ${player.station.name} · Live Radio` : base;
    document.title = wantedTitle.current;
  }, [player.station, player.status, country, genre, filtersTouched, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const keep = () => {
      if (wantedTitle.current && document.title !== wantedTitle.current) document.title = wantedTitle.current;
    };
    const mo = new MutationObserver(keep);
    mo.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, []);

  // Browse links are real links for search engines; in the app they just switch filters.
  const browse = (e: React.MouseEvent, next: { country?: string; genre?: string }) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setQuery("");
    setSearch("");
    if (next.country !== undefined) setCountry(next.country);
    if (next.genre !== undefined) setGenre(next.genre);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Installable, and the app shell opens without a connection.
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const renderList = (list: Station[]) => (
    <ul className="grid">
      {list.map((s) => (
        <StationCard
          key={s.id}
          station={s}
          status={player.station?.id === s.id ? player.status : null}
          favorite={favIds.has(s.id)}
          onPlay={(st) => play(st, list)}
          onToggleFavorite={toggleFavorite}
        />
      ))}
    </ul>
  );

  return (
    <div className={`app${player.station ? " has-player" : ""}`}>
      <header className="top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Live Radio</span>
        </div>
        <nav className="tabs" aria-label="Sections">
          {(
            [
              ["discover", "Discover"],
              ["favorites", `Favorites${favorites.length ? ` (${favorites.length})` : ""}`],
              ["recent", "Recent"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)} aria-current={tab === id}>
              {label}
            </button>
          ))}
        </nav>
      </header>

      {!online && (
        <div className="banner" role="status">
          You&apos;re offline. Live radio needs Wi-Fi or mobile data; it will work again as soon as you&apos;re connected.
        </div>
      )}

      <main>
        {tab === "discover" && (
          <>
            <div className="intro">
              <h1>{copy.h1}</h1>
              <p>{copy.intro}</p>
            </div>

            <div className="filters">
              <label className="search">
                <SearchIcon />
                <input
                  type="search"
                  placeholder="Search stations…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search stations by name"
                />
              </label>
              <CountryPicker
                countries={countries}
                value={country}
                detected={detected}
                recent={recentCountries}
                onChange={setCountry}
              />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
                <option value="votes">Top rated</option>
                <option value="clickcount">Most played</option>
              </select>
            </div>

            <div className="chips" role="group" aria-label="Genre">
              <button className="surprise" onClick={surprise} disabled={surprising} aria-busy={surprising}>
                <DiceIcon />
                {surprising ? "Picking…" : "Surprise me"}
              </button>
              {["", ...GENRES, ...(genre && !GENRES.includes(genre) ? [genre] : [])].map((g) => (
                <button key={g || "all"} className={genre === g ? "on" : ""} onClick={() => setGenre(g)} aria-pressed={genre === g}>
                  {g || "All"}
                </button>
              ))}
            </div>

            {(search || country || genre) && (
              <div className="active-filters">
                <span>
                  Showing {genre ? <b>{genre}</b> : "stations"}
                  {search && (
                    <>
                      {" "}matching <b>“{search}”</b>
                    </>
                  )}
                  {country && (
                    <>
                      {" "}from <b>{flagEmoji(country)} {countryName(country)}</b>
                    </>
                  )}
                </span>
                <button
                  className="link"
                  onClick={() => {
                    setQuery("");
                    setSearch("");
                    setGenre("");
                    setCountryValue("");
                  }}
                >
                  Clear all
                </button>
              </div>
            )}

            {error && (
              <div className="notice error">
                {error}{" "}
                <button className="link" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </button>
              </div>
            )}

            {stations.length > 0 && renderList(stations)}

            {loading && stations.length === 0 && (
              <ul className="grid" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <li key={i} className="card skeleton" />
                ))}
              </ul>
            )}

            {!loading && !error && stations.length === 0 && (
              <EmptyState
                icon="🔍"
                title="No stations found"
                text="Try another search, genre or country."
                action={{
                  label: "Clear filters",
                  onClick: () => {
                    setQuery("");
                    setSearch("");
                    setGenre("");
                    setCountryValue("");
                  },
                }}
              />
            )}

            {hasMore && stations.length > 0 && (
              <div className="more">
                <button onClick={loadMore} disabled={loading}>
                  {loading ? "Loading…" : "Load more stations"}
                </button>
              </div>
            )}
          </>
        )}

        {tab === "favorites" &&
          (favorites.length ? (
            renderList(favorites)
          ) : (
            <EmptyState
              icon="💜"
              title="No favorites yet"
              text="Tap the ♥ on any station and it will wait for you here."
              action={{ label: "Discover stations", onClick: () => setTab("discover") }}
            />
          ))}

        {tab === "recent" &&
          (recent.length ? (
            <>
              <div className="list-head">
                <span>Recently played</span>
                <button className="link" onClick={() => setRecent([])}>
                  Clear
                </button>
              </div>
              {renderList(recent)}
            </>
          ) : (
            <EmptyState
              icon="📻"
              title="Nothing played yet"
              text="Stations you listen to will show up here, so you can jump back in."
              action={{ label: "Start listening", onClick: () => setTab("discover") }}
            />
          ))}

        <div className="footer-spacer" />
        {tab === "discover" && (
          <nav className="browse" aria-label="Browse radio">
            <div>
              <h2>Radio by genre</h2>
              <ul>
                {SEO_GENRES.map((g) => (
                  <li key={g.tag}>
                    <a href={listingPath(country, g.tag)} onClick={(e) => browse(e, { genre: g.tag })}>
                      {g.name} radio{country ? ` ${countryName(country)}` : ""}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Radio by country</h2>
              <ul>
                {BROWSE_COUNTRIES.map((c) => (
                  <li key={c}>
                    <a href={listingPath(c, "")} onClick={(e) => browse(e, { country: c, genre: "" })}>
                      {flagEmoji(c)} {countryName(c)} radio
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
        <SiteFooter />
      </main>

      {player.station && (
        <PlayerBar
          station={player.station}
          status={player.status}
          volume={player.volume}
          favorite={favIds.has(player.station.id)}
          onToggle={player.toggle}
          onRetry={retry}
          onNext={() => stepRef.current(1)}
          onPrev={() => stepRef.current(-1)}
          onVolume={player.setVolume}
          onToggleFavorite={() => player.station && toggleFavorite(player.station)}
          onExpand={() => setExpanded(true)}
          skipIn={skipIn}
          onCancelSkip={() => setSkipIn(null)}
          sleepLeft={sleep.remaining}
        />
      )}

      {expanded && player.station && (
        <NowPlaying
          station={player.station}
          status={player.status}
          volume={player.volume}
          queue={queue.list.length ? queue.list : [player.station]}
          queueLabel={queue.label || "Live Radio"}
          favIds={favIds}
          onClose={() => setExpanded(false)}
          onToggle={player.toggle}
          onRetry={retry}
          onNext={() => stepRef.current(1)}
          onPrev={() => stepRef.current(-1)}
          onVolume={player.setVolume}
          onToggleFavorite={toggleFavorite}
          onPlay={(s) => play(s, queue.list, queue.label)}
          onPlayFrom={(s, list, label) => play(s, list, label)}
          skipIn={skipIn}
          onCancelSkip={() => setSkipIn(null)}
          sleep={sleep}
          castAvailable={player.castAvailable}
          casting={player.casting}
          onCast={player.cast}
        />
      )}
    </div>
  );
}
