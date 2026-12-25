import { Check } from "lucide-react";

import styles from "./Steps.module.css";

const STEPS = ["Search", "Flights", "Passengers", "Payment"];

/** Where the user is in the booking. `current` is the index of the active step. */
export default function Steps({ current }) {
  return (
    <ol className={styles.steps} aria-label="Booking progress">
      {STEPS.map((name, i) => (
        <li
          key={name}
          className={i < current ? styles.done : i === current ? styles.current : undefined}
          aria-current={i === current ? "step" : undefined}
        >
          <span className={styles.dot} aria-hidden="true">
            {i < current ? <Check size={14} /> : i + 1}
          </span>
          {name}
          {i < current && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}
