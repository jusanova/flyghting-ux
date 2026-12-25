import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getMyBookings } from "../api/bookings";
import { apiMessage } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import Loading from "../components/Loading";
import { formatShortDate } from "../utils/dates";
import { formatPrice } from "../utils/money";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/Lists.module.css";

const STATUS = {
  PENDING: "Waiting for payment",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export default function MyBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getMyBookings()
      .then((res) => setBookings(res.data))
      .catch((err) => setError(apiMessage(err, "We couldn't load your bookings.")));
  }, []);

  return (
    <div className={`${layout.container} ${layout.content}`}>
      <h1>My bookings</h1>
      <p className={layout.lead}>Signed in as {user.fullName}</p>

      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {!bookings && !error && <Loading>Loading your bookings…</Loading>}

      {bookings?.length === 0 && (
        <div className={styles.empty}>
          <p>You have no bookings yet.</p>
          <Link to="/" className="btn btn-primary">
            Search flights
          </Link>
        </div>
      )}

      {bookings?.length > 0 && (
        <ul className={styles.list}>
          {bookings.map((b) => {
            const items = [...b.items].sort((x, y) => x.departureTime.localeCompare(y.departureTime));
            const first = items[0];
            const people = new Set(items.map((i) => `${i.firstname} ${i.lastname}`)).size;
            return (
              <li key={b.id} className={styles.booking}>
                <div>
                  <h2>
                    <Link to={`/bookings/${b.id}`}>
                      {first.originCity} to {first.destinationCity}
                    </Link>
                  </h2>
                  <p>
                    {formatShortDate(first.departureTime)}, {people} {people === 1 ? "passenger" : "passengers"},
                    reference {b.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <span className={`${styles.badge} ${styles[b.status.toLowerCase()]}`}>{STATUS[b.status]}</span>
                <strong className={styles.price}>{formatPrice(b.total)}</strong>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
