import { Link } from "react-router-dom";

import { ROUTES } from "../data/routes";
import { formatPrice } from "../utils/money";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/Lists.module.css";

export default function DestinationsPage() {
  return (
    <div className={`${layout.container} ${layout.content}`}>
      <h1>Flight destinations from Riga</h1>
      <p className={layout.lead}>Popular direct routes. Open one to see the flight days and book.</p>
      <img
        className={styles.picture}
        src="/images/sky-1200.webp"
        srcSet="/images/sky-480.webp 480w, /images/sky-800.webp 800w, /images/sky-1200.webp 1200w"
        sizes="(max-width: 1152px) calc(100vw - 32px), 1120px"
        width="1200"
        height="450"
        alt="Aircraft wing above the clouds at sunrise"
      />
      <ul className={styles.grid}>
        {ROUTES.map((r) => (
          <li key={r.slug} className={styles.tile}>
            <h2>
              <Link to={`/flights/${r.slug}`}>
                {r.from.city} to {r.to.city}
              </Link>
            </h2>
            <p>
              {r.to.country}, from <strong>{formatPrice(r.priceFrom)}</strong>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
