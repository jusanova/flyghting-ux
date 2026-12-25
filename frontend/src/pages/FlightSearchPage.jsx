import { ArrowRightLeft, CalendarCheck, History, MapPin, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { getAvailableDates } from "../api/flights";
import AirportAutocomplete from "../components/AirportAutocomplete";
import DatePicker from "../components/DatePicker";
import { suggestAirports } from "../api/airports";
import { readRecentSearches } from "../consent/useConsent";
import { formatShortDate, toIsoDate } from "../utils/dates";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/FlightSearchPage.module.css";

/**
 * Days with flights from `origin` to `destination` (IATA codes).
 * Returns { dates: Set<"yyyy-MM-dd"> | null, loading, error, retry }.
 * `dates` is null when the route is unknown (airports not picked): then any future day is allowed.
 * While loading or after a failed lookup no day can be picked; `retry` asks again.
 */
function useRouteDates(origin, destination) {
  const key = origin && destination ? `${origin}-${destination}` : null;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ id: null, dates: null, error: false });
  const id = key && `${key}#${attempt}`;

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    getAvailableDates(origin, destination, controller.signal)
      .then((res) => setResult({ id, dates: new Set(res.data), error: false }))
      .catch((err) => {
        if (err.name !== "CanceledError") setResult({ id, dates: null, error: true });
      });
    return () => controller.abort();
  }, [id, origin, destination]);

  const retry = () => setAttempt((n) => n + 1);
  if (!id) return { dates: null, loading: false, error: false, retry };
  if (result.id !== id) return { dates: null, loading: true, error: false, retry };
  return { dates: result.dates, loading: false, error: result.error, retry };
}

const FEATURES = [
  { icon: MapPin, title: "Smart airport search", text: "Start typing a city or code and pick from live suggestions." },
  { icon: CalendarCheck, title: "Only real flight dates", text: "The calendar highlights the days your route actually flies." },
  { icon: Ticket, title: "Book in minutes", text: "Add passengers, review the total and confirm in one place." },
];

const airportText = (airport) => `${airport.city} (${airport.iata})`;

function FlightSearchPage() {
  const navigate = useNavigate();

  const [params] = useSearchParams();

  const [tripType, setTripType] = useState("ONE_WAY");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originAirport, setOriginAirport] = useState(null);
  const [destinationAirport, setDestinationAirport] = useState(null);
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [recent, setRecent] = useState([]);

  // Values from the address, e.g. /?from=RIX&to=BRU&depart=2027-01-05 ("Modify search", route pages)
  useEffect(() => {
    const fill = (code, setText, setAirport) => {
      if (!code) return;
      suggestAirports(code, 1)
        .then((res) => {
          const airport = res.data[0];
          if (airport?.iata !== code.toUpperCase()) return setText(code);
          setText(airportText(airport));
          setAirport(airport);
        })
        .catch(() => setText(code));
    };
    fill(params.get("from"), setOrigin, setOriginAirport);
    fill(params.get("to"), setDestination, setDestinationAirport);
    /* eslint-disable react-hooks/set-state-in-effect -- the address is known only in the browser */
    if (params.get("depart")) setDepartureDate(params.get("depart"));
    if (params.get("return")) {
      setReturnDate(params.get("return"));
      setTripType("ROUND_TRIP");
    }
    setRecent(readRecentSearches());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [params]);


  const today = toIsoDate(new Date());
  const isRoundTrip = tripType === "ROUND_TRIP";

  const outbound = useRouteDates(originAirport?.iata, destinationAirport?.iata);
  const inbound = useRouteDates(
    isRoundTrip ? destinationAirport?.iata : null,
    isRoundTrip ? originAirport?.iata : null
  );

  // A picked date stays only while it is still valid for the current route/departure
  const fitsRoute = (route, iso) => !route.error && (!route.dates || route.dates.has(iso));
  const departure = departureDate >= today && fitsRoute(outbound, departureDate) ? departureDate : "";
  const returnMin = departure || today;
  const ret = returnDate >= returnMin && fitsRoute(inbound, returnDate) ? returnDate : "";

  const swapAirports = () => {
    setOrigin(destination);
    setDestination(origin);
    setOriginAirport(destinationAirport);
    setDestinationAirport(originAirport);
  };

  const missing = {
    origin: !origin.trim() && "where you fly from",
    destination: !destination.trim() && "where you fly to",
    departure: !departure && "a departure date",
    ret: isRoundTrip && !ret && "a return date",
  };
  const missingList = Object.values(missing).filter(Boolean);
  const showErrors = submitted && missingList.length > 0;
  const samePlace = originAirport && originAirport.iata === destinationAirport?.iata;

  const handleSearch = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (missingList.length || samePlace) return;

    // Prefer the IATA code of a picked suggestion; fall back to free text (city/country/code)
    const from = (originAirport?.iata ?? origin.trim()).toLowerCase();
    const to = (destinationAirport?.iata ?? destination.trim()).toLowerCase();
    navigate(
      ["/search", encodeURIComponent(from), encodeURIComponent(to), departure, isRoundTrip && ret]
        .filter(Boolean)
        .join("/")
    );
  };

  return (
    <>
      <section className={styles.hero}>
        <div className={`${layout.container} ${styles.heroInner}`}>
          <div className={styles.heroText}>
            <h1>Book your next flight</h1>
            <p>Fast search, clear prices, simple booking.</p>
          </div>

          <form className={styles.searchCard} onSubmit={handleSearch} noValidate aria-label="Flight search">
            <fieldset className={styles.tripType}>
              <legend className="sr-only">Trip type</legend>
              {[
                ["ONE_WAY", "One-way"],
                ["ROUND_TRIP", "Round-trip"],
              ].map(([type, text]) => (
                <label
                  key={type}
                  className={`${styles.tripOption} ${tripType === type ? styles.tripOptionActive : ""}`}
                >
                  <input
                    type="radio"
                    name="tripType"
                    checked={tripType === type}
                    onChange={() => setTripType(type)}
                  />
                  {text}
                </label>
              ))}
            </fieldset>

            <div className={`${styles.formRow} ${isRoundTrip ? styles.formRowRound : ""}`}>
              <div className={styles.route}>
                <AirportAutocomplete
                  label="From"
                  placeholder="City or airport"
                  value={origin}
                  onChange={setOrigin}
                  onSelect={setOriginAirport}
                  invalid={showErrors && Boolean(missing.origin)}
                />

                <button
                  type="button"
                  className={styles.swapBtn}
                  onClick={swapAirports}
                  aria-label="Swap origin and destination"
                  title="Swap"
                >
                  <ArrowRightLeft size={18} aria-hidden="true" />
                </button>

                <AirportAutocomplete
                  label="To"
                  placeholder="City or airport"
                  value={destination}
                  onChange={setDestination}
                  onSelect={setDestinationAirport}
                  invalid={(showErrors && Boolean(missing.destination)) || (submitted && samePlace)}
                />
              </div>

              <DatePicker
                label="Departure"
                placeholder="Add date"
                value={departure}
                onChange={setDepartureDate}
                minDate={today}
                availableDates={outbound.dates}
                loading={outbound.loading}
                error={outbound.error}
                onRetry={outbound.retry}
                invalid={showErrors && Boolean(missing.departure)}
              />

              {isRoundTrip && (
                <DatePicker
                  label="Return"
                  placeholder="Add date"
                  value={ret}
                  onChange={setReturnDate}
                  minDate={returnMin}
                  availableDates={inbound.dates}
                  loading={inbound.loading}
                  error={inbound.error}
                  onRetry={inbound.retry}
                  invalid={showErrors && Boolean(missing.ret)}
                  align="right"
                />
              )}

              <button type="submit" className={styles.searchBtn}>
                Search
              </button>
            </div>

            <div role="alert">
              {showErrors && (
                <p className={styles.error}>
                  Please choose {new Intl.ListFormat("en").format(missingList)}.
                </p>
              )}
              {submitted && samePlace && (
                <p className={styles.error}>The origin and the destination are the same airport.</p>
              )}
            </div>

            {recent.length > 0 && (
              <div className={styles.recent}>
                <h2>Recent searches</h2>
                <ul>
                  {recent.map((item) => (
                    <li key={item.url}>
                      <Link to={item.url}>
                        <History size={16} aria-hidden="true" />
                        {item.label}, {formatShortDate(item.departure)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
      </section>

      <div className={`${layout.container} ${styles.features}`}>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <section key={title} className={styles.feature}>
            <span className={styles.featureIcon}>
              <Icon size={20} aria-hidden="true" />
            </span>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

export default FlightSearchPage;
