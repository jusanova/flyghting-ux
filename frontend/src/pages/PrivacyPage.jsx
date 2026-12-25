import { useConsent } from "../consent/useConsent";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/Lists.module.css";

const COOKIES = [
  ["JSESSIONID", "Necessary", "Keeps you signed in. Scripts cannot read it.", "30 minutes without activity"],
  ["XSRF-TOKEN", "Necessary", "Protects forms against forged requests.", "Until the browser is closed"],
  ["cookie_consent", "Necessary", "Remembers your cookie choice.", "180 days"],
  ["recent_searches", "Preferences", "Your last three searches, kept only on this device.", "Until the flights pass or you switch it off"],
];

export default function PrivacyPage() {
  const { setEditing } = useConsent();
  return (
    <div className={`${layout.container} ${layout.content} `}>
      <div className={styles.text}>
        <h1>Privacy and cookies</h1>
        <p className={layout.lead}>What we store, why we need it and how you can change it.</p>

        <h2>Account data</h2>
        <p>
          We store your name, email address, saved passengers and bookings, because a booking is not
          possible without them. Other customers cannot see them.
        </p>
        <p>
          Your password is stored only as a BCrypt hash. It cannot be turned back into the password,
          so nobody can read it, including administrators.
        </p>

        <h2>Activity log</h2>
        <p>
          We record the time of registration, sign-in, booking, payment and cancellation. Administrators
          use this log to solve problems. It does not contain passwords, passport numbers or IP addresses.
        </p>
      </div>

      <h2>Cookies and similar storage</h2>
      <div className={styles.tableWrap} role="region" aria-label="Cookies" tabIndex={0}>
        <table className={styles.table}>
          <thead>
            <tr>
              {["Name", "Type", "Purpose", "Kept for"].map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COOKIES.map((row) => (
              <tr key={row[0]}>
                {row.map((c) => (
                  <td key={c}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <button type="button" className="btn btn-secondary" onClick={() => setEditing(true)}>
          Change cookie settings
        </button>
      </p>
    </div>
  );
}
