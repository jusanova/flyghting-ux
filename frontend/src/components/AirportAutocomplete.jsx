import { Plane } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { suggestAirports } from "../api/airports";
import styles from "./AirportAutocomplete.module.css";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

function formatAirport(airport) {
  return `${airport.city} (${airport.iata})`;
}

/**
 * Text input with live airport suggestions.
 * `value` is the visible text; `onSelect(airport | null)` reports the chosen airport
 * (null when the user edits the text after picking one).
 */
function AirportAutocomplete({ label, value, onChange, onSelect, placeholder, invalid }) {
  const listId = useId();
  const inputId = useId();
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [typed, setTyped] = useState(false);
  const wrapperRef = useRef(null);

  // Fetch suggestions (debounced) while the user types
  useEffect(() => {
    const query = value.trim();
    // Dropdown is hidden in this case (see showList), so stale results are never shown
    if (!typed || query.length < MIN_CHARS) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      suggestAirports(query, 8, controller.signal)
        .then((res) => {
          setSuggestions(res.data);
          setActiveIndex(res.data.length ? 0 : -1);
        })
        .catch((err) => {
          if (err.name !== "CanceledError") setSuggestions([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, typed]);

  // Close when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const select = (airport) => {
    onChange(formatAirport(airport));
    onSelect(airport);
    setTyped(false);
    setOpen(false);
    setSuggestions([]);
  };

  const handleKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      select(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const query = value.trim();
  const showList = open && typed && query.length >= MIN_CHARS;

  return (
    <div className={`${styles.wrapper} ${invalid ? styles.invalid : ""}`} ref={wrapperRef}>
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-invalid={invalid || undefined}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          onSelect(null);
          setTyped(true);
          setActiveIndex(-1); // Enter must not pick a suggestion for the older text
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />

      <span className="sr-only" role="status">
        {showList && !loading && suggestions.length > 0 ? `${suggestions.length} airports found` : ""}
      </span>

      {showList && suggestions.length === 0 && (
        <p className={`${styles.dropdown} ${styles.status}`} role="status">
          {loading ? "Searching…" : "No airports found. Check the spelling or try a nearby city."}
        </p>
      )}

      {showList && suggestions.length > 0 && (
        <ul className={styles.dropdown} id={listId} role="listbox" aria-label={`${label}: airports`}>
          {suggestions.map((airport, i) => (
            <li
              key={airport.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              className={`${styles.option} ${i === activeIndex ? styles.active : ""}`}
              onMouseMove={() => setActiveIndex(i)}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the input
                select(airport);
              }}
            >
              <span className={styles.icon}>
                <Plane size={16} aria-hidden="true" />
              </span>
              <span className={styles.text}>
                <span className={styles.primary}>
                  {airport.city}, {airport.country}
                </span>
                <span className={styles.secondary}>{airport.name}</span>
              </span>
              <span className={styles.code}>{airport.iata}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default AirportAutocomplete;
