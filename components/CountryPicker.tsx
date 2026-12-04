"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Country } from "@/lib/types";
import { flagEmoji } from "@/lib/format";
import { ChevronDownIcon, SearchIcon } from "./icons";

// Radio Browser uses formal names ("The Russian Federation"); show the common ones.
const displayNames = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

// Extra words people search with.
const ALIASES: Record<string, string> = {
  US: "usa america",
  GB: "uk britain england scotland wales",
  AE: "uae emirates dubai",
  KR: "korea",
  KP: "korea",
  NL: "holland",
  CZ: "czechia",
  RU: "russia",
  IR: "persia",
  CI: "ivory coast",
};

export function countryName(code: string, fallback = code): string {
  try {
    return displayNames?.of(code) ?? fallback;
  } catch {
    return fallback;
  }
}

interface Props {
  countries: Country[];
  value: string; // "" = all countries
  detected: string | null;
  recent: string[];
  onChange: (code: string) => void;
}

interface Option {
  key: string;
  code: string;
  label: string;
  count?: number;
  section: string;
}

export default function CountryPicker({ countries, value, detected, recent, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const named = useMemo(
    () =>
      countries
        .map((c) => ({ ...c, label: countryName(c.code, c.name) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [countries],
  );
  const byCode = useMemo(() => new Map(named.map((c) => [c.code, c])), [named]);

  const options = useMemo<Option[]>(() => {
    const q = query.trim().toLowerCase();
    const opt = (code: string, section: string): Option | null => {
      const c = byCode.get(code);
      return c ? { key: `${section}:${code}`, code, label: c.label, count: c.count, section } : null;
    };

    if (q) {
      const scored = named
        .map((c) => {
          const hay = `${c.label} ${c.name} ${ALIASES[c.code] ?? ""}`.toLowerCase();
          const label = c.label.toLowerCase();
          const score =
            c.code.toLowerCase() === q ? 0 : label.startsWith(q) ? 1 : hay.split(/\s+/).some((w) => w.startsWith(q)) ? 2 : hay.includes(q) ? 3 : -1;
          return { c, score };
        })
        .filter((x) => x.score >= 0)
        .sort((a, b) => a.score - b.score || a.c.label.localeCompare(b.c.label));
      return scored.map(({ c }) => ({ key: `r:${c.code}`, code: c.code, label: c.label, count: c.count, section: "Results" }));
    }

    const out: Option[] = [];
    if (detected) {
      const o = opt(detected, "Your location");
      if (o) out.push(o);
    }
    for (const code of recent) {
      if (code === detected) continue;
      const o = opt(code, "Recent");
      if (o) out.push(o);
    }
    out.push({ key: "all", code: "", label: "All countries", section: "Everywhere" });
    for (const c of named) out.push({ key: `a:${c.code}`, code: c.code, label: c.label, count: c.count, section: "All countries" });
    return out;
  }, [query, named, byCode, detected, recent]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const choose = (code: string) => {
    onChange(code);
    close();
  };

  // Open: focus the search box (not on touch screens, where the keyboard would cover the list).
  useEffect(() => {
    if (!open) return;
    const selected = options.findIndex((o) => o.code === value && o.section !== "Your location" && o.section !== "Recent");
    setActive(Math.max(0, selected));
    if (matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
    // Run once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && query) setActive(0);
  }, [query, open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = options[active];
      if (o) choose(o.code);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  const current = value ? byCode.get(value) : null;
  const buttonLabel = value ? `${flagEmoji(value)} ${current?.label ?? countryName(value)}` : "🌍 All countries";

  let lastSection = "";
  return (
    <div className="cp" ref={rootRef}>
      <button
        type="button"
        className="cp-btn"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country: ${value ? (current?.label ?? value) : "All countries"}`}
      >
        <span className="cp-btn-label">{buttonLabel}</span>
        <ChevronDownIcon size={18} />
      </button>

      {open && (
        <>
          <div className="cp-backdrop" onClick={close} />
          <div className="cp-pop" onKeyDown={onKey}>
            <div className="cp-head">Choose a country</div>
            <label className="cp-search">
              <SearchIcon size={18} />
              <input
                ref={inputRef}
                type="search"
                placeholder={`Search ${countries.length || ""} countries…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
                aria-label="Search countries"
                autoComplete="off"
              />
            </label>
            <ul className="cp-list" id={listId} role="listbox" ref={listRef}>
              {options.length === 0 && <li className="cp-empty">No country matches “{query}”</li>}
              {options.map((o, i) => {
                const heading = o.section !== lastSection && !query ? o.section : null;
                lastSection = o.section;
                const selected = o.code === value;
                return [
                  heading && (
                    <li key={`h:${heading}`} className="cp-section" role="presentation">
                      {heading}
                    </li>
                  ),
                  <li
                    key={o.key}
                    id={`${listId}-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={selected}
                    className={`cp-opt${i === active ? " active" : ""}${selected ? " selected" : ""}`}
                    onPointerMove={() => setActive(i)}
                    onClick={() => choose(o.code)}
                  >
                    <span className="cp-flag">{o.code ? flagEmoji(o.code) : "🌍"}</span>
                    <span className="cp-name">
                      {o.label}
                      {o.section === "Your location" && <small> · your location</small>}
                    </span>
                    {o.count !== undefined && <span className="cp-count">{o.count}</span>}
                    {selected && <span className="cp-check">✓</span>}
                  </li>,
                ];
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
