import { ArrowRight, ArrowRightLeft, CalendarX, CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { createBooking } from "../api/bookings";
import { apiMessage } from "../api/errors";
import { searchOneWay, searchRoundTrip } from "../api/flights";
import { useAuth } from "../auth/useAuth";
import FlightCard from "../components/FlightCard";
import Loading from "../components/Loading";
import Steps from "../components/Steps";
import Weather from "../components/Weather";
import { rememberSearch } from "../consent/useConsent";
import { formatLongDate } from "../utils/dates";
import { formatPrice } from "../utils/money";
import { usePlaceName } from "../utils/useAirport";

import layout from "./styles/PageLayout.module.css";
import styles from "./styles/FlightResultPage.module.css";

const toYYMMDD = (iso) => iso.slice(2).replaceAll("-", "");

function FlightSection({ title, subtitle, flights, selectedId, onSelect, busyId, actionLabel, searchUrl }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2>{title}</h2>
        <span className={styles.sectionMeta}>
          {subtitle} · {flights.length} {flights.length === 1 ? "flight" : "flights"}
        </span>
      </div>

      {flights.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>
            <CalendarX size={20} aria-hidden="true" />
          </span>
          <p>No flights on this day.</p>
          <Link to={searchUrl}>Try another date</Link>
        </div>
      ) : (
        <div className={styles.list}>
          {flights.map((f) => (
            <FlightCard
              key={f.id}
              flight={f}
              selected={selectedId === f.id}
              busy={busyId === f.id}
              actionLabel={actionLabel}
              onAction={() => onSelect(f)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * /search/rix/bru/2027-01-05/2027-01-09?out=474&back=480
 * The whole state is in the address: refresh, Back, sharing and sign-in keep the search and the choice.
 */
function FlightResultPage() {
  const { origin, destination, departure, returnDate } = useParams();
  const { pathname, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [state, setState] = useState({ key: null });
  const [bookingError, setBookingError] = useState(null);
  const [busy, setBusy] = useState(false);

  const from = usePlaceName(origin);
  const to = usePlaceName(destination);
  const isRoundTrip = Boolean(returnDate);

  useEffect(() => {
    let active = true;
    const request = returnDate
      ? searchRoundTrip(origin, destination, toYYMMDD(departure), toYYMMDD(returnDate))
      : searchOneWay(origin, destination, toYYMMDD(departure));
    request
      .then(({ data }) => {
        if (!active) return;
        setState({ key: pathname, outbound: data.outbound ?? data.flights, inbound: data.inbound });
        rememberSearch({
          url: pathname,
          departure,
          label: `${origin.toUpperCase()} to ${destination.toUpperCase()}`,
        });
      })
      .catch((err) => {
        if (active) setState({ key: pathname, error: apiMessage(err, "Flight search failed. Please try again.") });
      });
    return () => {
      active = false;
    };
  }, [origin, destination, departure, returnDate, pathname]);

  const loading = state.key !== pathname;
  const { error, outbound = [], inbound = [] } = loading ? {} : state;

  const selectedOutbound = outbound.find((f) => String(f.id) === params.get("out"));
  const selectedInbound = inbound?.find((f) => String(f.id) === params.get("back"));
  const chosen = isRoundTrip ? [selectedOutbound, selectedInbound] : [selectedOutbound];
  const ready = chosen.every(Boolean);
  const total = ready ? chosen.reduce((sum, f) => sum + Number(f.price), 0) : null;

  const select = (name) => (flight) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (next.get(name) === String(flight.id)) next.delete(name);
        else next.set(name, flight.id);
        return next;
      },
      { replace: true, preventScrollReset: true }
    );

  const startBooking = async () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(pathname + search)}`);
      return;
    }
    setBusy(true);
    setBookingError(null);
    try {
      const res = await createBooking();
      navigate(`/bookings/${res.data.id}?flights=${chosen.map((f) => f.id).join(",")}`);
    } catch (err) {
      setBookingError(apiMessage(err, "Could not start the booking. Please try again."));
      setBusy(false);
    }
  };

  const searchUrl = `/?from=${encodeURIComponent(origin)}&to=${encodeURIComponent(destination)}&depart=${departure}${returnDate ? `&return=${returnDate}` : ""}`;
  const Arrow = isRoundTrip ? ArrowRightLeft : ArrowRight;
  const hint = !selectedOutbound
    ? isRoundTrip
      ? "Select an outbound flight"
      : "Select a flight"
    : "Now select a return flight";

  return (
    <>
      <section className={styles.summaryBand} aria-label="Your search">
        <div className={layout.container}>
          <Steps current={1} />
          <div className={styles.summary}>
            <div>
              <h1 className={styles.route}>
                {from.label} <Arrow className={styles.arrow} size={24} aria-label={isRoundTrip ? "and back from" : "to"} />{" "}
                {to.label}
              </h1>
              <p className={styles.dates}>
                {isRoundTrip ? "Round-trip" : "One-way"}, {formatLongDate(departure)}
                {isRoundTrip && ` to ${formatLongDate(returnDate)}`}
              </p>
            </div>
            <Link to={searchUrl} className={styles.modifyBtn}>
              Modify search
            </Link>
          </div>
        </div>
      </section>

      <div className={`${layout.container} ${styles.content} ${styles.withBar}`}>
        {bookingError && (
          <p className="notice notice-error" role="alert">
            {bookingError}
          </p>
        )}

        {to.iata && <Weather iata={to.iata} city={to.city} />}

        {loading && <Loading>Searching flights…</Loading>}

        {error && (
          <div className={styles.empty} role="alert">
            <span className={styles.emptyIcon}>
              <CircleAlert size={20} aria-hidden="true" />
            </span>
            <p>{error}</p>
            <Link to={searchUrl}>Change the search</Link>
          </div>
        )}

        {!loading && !error && (
          <>
            <FlightSection
              title={isRoundTrip ? "1. Outbound flight" : "Choose your flight"}
              subtitle={formatLongDate(departure)}
              flights={outbound}
              selectedId={selectedOutbound?.id}
              onSelect={select("out")}
              searchUrl={searchUrl}
            />
            {isRoundTrip && (
              <FlightSection
                title="2. Return flight"
                subtitle={formatLongDate(returnDate)}
                flights={inbound}
                selectedId={selectedInbound?.id}
                onSelect={select("back")}
                searchUrl={searchUrl}
              />
            )}
          </>
        )}
      </div>

      {!loading && !error && (
        <section className={styles.bar} aria-label="Selected flights">
          <div className={`${layout.container} ${styles.barInner}`}>
            <div className={styles.barInfo} role="status">
              <span className={styles.barLabel}>{ready ? "Total per person" : hint}</span>
              {ready && <span className={styles.barTotal}>{formatPrice(total)}</span>}
            </div>
            <button type="button" className={styles.continueBtn} disabled={!ready || busy} onClick={startBooking}>
              {busy ? "Please wait…" : user ? "Continue to booking" : "Sign in to book"}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

export default FlightResultPage;
