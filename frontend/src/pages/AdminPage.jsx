import { useEffect, useState } from "react";

import { getActivity, getUsers } from "../api/admin";
import { apiMessage } from "../api/errors";
import Loading from "../components/Loading";
import { LOCALE } from "../utils/dates";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/Lists.module.css";

const ACTIONS = {
  REGISTER: "Registered",
  LOGIN: "Signed in",
  LOGIN_FAILED: "Failed sign-in",
  LOGOUT: "Signed out",
  BOOKING_CREATED: "Started a booking",
  PASSENGER_ADDED: "Added a passenger",
  PASSENGER_REMOVED: "Removed a passenger",
  BOOKING_PAID: "Paid",
  BOOKING_CANCELED: "Canceled a booking",
};

const time = (iso) =>
  new Date(iso).toLocaleString(LOCALE, { dateStyle: "medium", timeStyle: "short" });

function Table({ caption, head, rows }) {
  return (
    <div className={styles.tableWrap} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, ...cells]) => (
            <tr key={key}>
              {cells.map((c, i) => (
                <td key={head[i]}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getUsers(), getActivity()])
      .then(([users, activity]) => setData({ users: users.data, activity: activity.data }))
      .catch((err) => setError(apiMessage(err, "We couldn't load the data.")));
  }, []);

  return (
    <div className={`${layout.container} ${layout.content}`}>
      <h1>Administration</h1>
      <p className={layout.lead}>
        Users and their latest actions. Passwords are not shown because the system does not know them.
      </p>
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <Loading />}
      {data && (
        <div className={styles.tables}>
          <Table
            caption="Users"
            head={["Name", "Email", "Role", "Registered", "Bookings"]}
            rows={data.users.map((u) => [
              u.id,
              u.fullName,
              u.email,
              u.role === "ADMIN" ? "Administrator" : "Customer",
              time(u.registeredAt),
              u.bookings,
            ])}
          />
          <Table
            caption="Latest actions"
            head={["Time", "Action", "User", "Details"]}
            rows={data.activity.map((a) => [
              a.id,
              time(a.createdAt),
              ACTIONS[a.action] ?? a.action,
              a.userEmail ?? "Unknown",
              a.details ?? "",
            ])}
          />
        </div>
      )}
    </div>
  );
}
