import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getAvailableDates } from "../api/flights";
import Weather from "../components/Weather";
import { findRoute } from "../data/routes";
import { formatLongDate } from "../utils/dates";
import { formatPrice } from "../utils/money";
import NotFoundPage from "./NotFoundPage";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/Lists.module.css";

export default function RoutePage() {
  const route = findRoute(useParams().slug);
  const [result, setResult] = useState({});

  useEffect(() => {
    if (!route) return;
    const controller = new AbortController();
    getAvailableDates(route.from.iata, route.to.iata, controller.signal)
      .then((res) => setResult({ slug: route.slug, dates: res.data.slice(0, 4) }))
      .catch(() => {});
    return () => controller.abort();
  }, [route]);

  if (!route) return <NotFoundPage />;
  const { from, to } = route;
  const dates = result.slug === route.slug ? result.dates : [];

  return (
    <div className={`${layout.container} ${layout.content}`}>
      <h1>
        Flights from {from.city} to {to.city}
      </h1>
      <p className={layout.lead}>{route.text}</p>
      <img
        className={styles.picture}
        src="/images/sky-1200.webp"
        srcSet="/images/sky-480.webp 480w, /images/sky-800.webp 800w, /images/sky-1200.webp 1200w"
        sizes="(max-width: 1152px) calc(100vw - 32px), 1120px"
        width="1200"
        height="450"
        alt="Aircraft wing above the clouds at sunrise"
      />
      <Link to={`/?from=${from.iata}&to=${to.iata}`} className="btn btn-accent">
        Search {from.city} to {to.city}
      </Link>

      <dl className={styles.facts}>
        <div>
          <dt>Lowest fare, one way</dt>
          <dd>{formatPrice(route.priceFrom)}</dd>
        </div>
        <div>
          <dt>Airports</dt>
          <dd>
            {from.iata} to {to.iata}
          </dd>
        </div>
        <div>
          <dt>Stops</dt>
          <dd>Direct flight</dd>
        </div>
      </dl>

      <div className={styles.text}>
        {dates.length > 0 && (
          <>
            <h2>Next flight days</h2>
            <ul className={styles.dates}>
              {dates.map((d) => (
                <li key={d}>
                  <Link to={`/search/${from.iata.toLowerCase()}/${to.iata.toLowerCase()}/${d}`}>
                    {formatLongDate(d)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Weather in {to.city}</h2>
        <Weather iata={to.iata} city={to.city} />
      </div>
    </div>
  );
}
