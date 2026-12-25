import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { fromIsoDate, LOCALE, toIsoDate } from "../utils/dates";
import styles from "./DatePicker.module.css";

const WEEKDAYS = [
  ["Mo", "Monday"],
  ["Tu", "Tuesday"],
  ["We", "Wednesday"],
  ["Th", "Thursday"],
  ["Fr", "Friday"],
  ["Sa", "Saturday"],
  ["Su", "Sunday"],
];

const format = (iso, options) => fromIsoDate(iso).toLocaleDateString(LOCALE, options);
const formatDisplay = (iso) => format(iso, { weekday: "short", day: "numeric", month: "short" });
const formatFull = (iso) =>
  format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Weeks of the month view, Monday first, padded with nulls. */
function buildWeeks(year, month) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array(offset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toIsoDate(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

function addDays(iso, days) {
  const d = fromIsoDate(iso);
  return toIsoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

function addMonths(iso, months) {
  const d = fromIsoDate(iso);
  const last = new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate();
  return toIsoDate(new Date(d.getFullYear(), d.getMonth() + months, Math.min(d.getDate(), last)));
}

/**
 * Calendar dialog that follows the ARIA date picker pattern: arrow keys move by day and week,
 * Page Up/Down by month, Home/End within the week, Enter selects, Escape closes.
 * - minDate: "yyyy-MM-dd"; earlier days cannot be selected
 * - availableDates: Set of "yyyy-MM-dd" or null; when a Set, only those days can be selected
 * - loading / error: flight dates are being fetched / could not be fetched; no day can be selected
 * - onRetry: called by the "Try again" button shown on error
 * - align: "left" | "right" edge the popover is anchored to
 */
function DatePicker({
  label,
  value,
  onChange,
  minDate,
  availableDates,
  loading,
  error,
  onRetry,
  placeholder,
  align = "left",
  invalid,
}) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(null);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const moveFocus = useRef(false);
  const monthId = useId();

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    wrapperRef.current?.querySelector('[data-day][tabindex="0"]')?.focus();
  }, [open, focused]);

  const isSelectable = (iso) =>
    !loading &&
    !error &&
    (!minDate || iso >= minDate) &&
    (!availableDates || availableDates.has(iso));

  const retry = () => {
    onRetry?.();
    // The button disappears while loading; keep focus inside the dialog
    wrapperRef.current?.querySelector('[data-day][tabindex="0"]')?.focus();
  };

  const toggleCalendar = () => {
    if (open) return setOpen(false);
    // Start on the selected day, else on the first bookable one
    const first =
      availableDates && [...availableDates].sort().find((d) => !minDate || d >= minDate);
    moveFocus.current = true;
    setFocused(value || first || minDate || toIsoDate(new Date()));
    setOpen(true);
  };

  const goTo = (iso, withFocus = true) => {
    moveFocus.current = withFocus;
    setFocused(minDate && iso < minDate ? minDate : iso);
  };

  const handleGridKey = (e) => {
    const weekday = (fromIsoDate(focused).getDay() + 6) % 7;
    const target = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -weekday),
      End: () => addDays(focused, 6 - weekday),
      PageUp: () => addMonths(focused, -1),
      PageDown: () => addMonths(focused, 1),
    }[e.key];
    if (!target) return;
    e.preventDefault();
    goTo(target());
  };

  const select = (iso) => {
    if (!isSelectable(iso)) return;
    onChange(iso);
    close();
  };

  const monthPrefix = focused?.slice(0, 7);
  const canGoBack = !minDate || monthPrefix > minDate.slice(0, 7);
  const today = toIsoDate(new Date());

  const bookable = availableDates ? [...availableDates].filter(isSelectable) : null;
  let footer = "";
  if (loading) footer = "Loading flight dates…";
  else if (error) footer = "Couldn't load flight dates for this route.";
  else if (bookable && bookable.length === 0) footer = "No upcoming flights on this route";
  else if (bookable) {
    footer = bookable.some((d) => d.startsWith(monthPrefix))
      ? "Highlighted days have flights"
      : "No flights this month";
  }

  return (
    <div
      className={styles.wrapper}
      ref={wrapperRef}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close();
      }}
      onBlur={(e) => {
        if (open && e.relatedTarget && !wrapperRef.current.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        className={`${styles.trigger} ${open ? styles.triggerOpen : ""} ${invalid ? styles.invalid : ""}`}
        onClick={toggleCalendar}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={styles.label}>{label}</span>
        <span className={value ? styles.value : `${styles.placeholder} ${error ? styles.errorText : ""}`}>
          {value ? formatDisplay(value) : error ? "Dates unavailable" : placeholder}
        </span>
        {loading && <span className={styles.loadingDot} aria-hidden="true" />}
      </button>

      {open && (
        <div
          className={`${styles.popover} ${align === "right" ? styles.popoverRight : ""}`}
          role="dialog"
          aria-label={`${label} date`}
        >
          <div className={styles.header}>
            <button
              type="button"
              className={styles.nav}
              disabled={!canGoBack}
              onClick={() => goTo(addMonths(focused, -1), false)}
              aria-label="Previous month"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <span id={monthId} className={styles.monthLabel} aria-live="polite">
              {format(focused, { month: "long", year: "numeric" })}
            </span>
            <button
              type="button"
              className={styles.nav}
              onClick={() => goTo(addMonths(focused, 1), false)}
              aria-label="Next month"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>

          <table className={styles.grid} role="grid" aria-labelledby={monthId} onKeyDown={handleGridKey}>
            <thead>
              <tr>
                {WEEKDAYS.map(([short, full]) => (
                  <th key={short} scope="col" abbr={full} className={styles.weekday}>
                    {short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buildWeeks(+monthPrefix.slice(0, 4), +monthPrefix.slice(5) - 1).map((week, i) => (
                <tr key={i}>
                  {week.map((iso, j) => {
                    if (!iso) return <td key={j} />;
                    const selectable = isSelectable(iso);
                    const classes = [
                      styles.day,
                      availableDates && selectable ? styles.hasFlight : "",
                      iso === value ? styles.selected : "",
                      iso === today ? styles.today : "",
                    ].join(" ");
                    return (
                      <td key={iso} aria-selected={iso === value}>
                        <button
                          type="button"
                          data-day={iso}
                          tabIndex={iso === focused ? 0 : -1}
                          className={classes}
                          aria-disabled={!selectable}
                          aria-label={`${formatFull(iso)}${selectable ? "" : ", not available"}`}
                          onClick={() => select(iso)}
                        >
                          {Number(iso.slice(8))}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <p className={`${styles.footer} ${error ? styles.errorText : ""}`} role="status">
            {footer}
          </p>
          {error && onRetry && (
            <button type="button" className={styles.retry} onClick={retry}>
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default DatePicker;
