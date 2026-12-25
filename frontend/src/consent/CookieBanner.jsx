import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import styles from "./CookieBanner.module.css";
import { useConsent } from "./useConsent";

function Preferences({ initial, onSave, onClose }) {
  const ref = useRef(null);
  const [preferences, setPreferences] = useState(initial);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => opener?.focus?.();
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="cookie-title" onClose={onClose}>
      <h2 id="cookie-title">Cookie settings</h2>
      <p>Choose what we may store in this browser. You can change it at any time.</p>

      <div className={styles.option}>
        <input type="checkbox" id="c-necessary" checked disabled readOnly aria-describedby="c-necessary-text" />
        <div>
          <label htmlFor="c-necessary">Necessary (always on)</label>
          <p id="c-necessary-text">
            Keep you signed in, protect forms against forged requests and remember this choice.
          </p>
        </div>
      </div>

      <div className={styles.option}>
        <input
          type="checkbox"
          id="c-preferences"
          checked={preferences}
          onChange={(e) => setPreferences(e.target.checked)}
          aria-describedby="c-preferences-text"
        />
        <div>
          <label htmlFor="c-preferences">Preferences</label>
          <p id="c-preferences-text">
            Remember your last three searches on this device. Turning it off deletes them.
          </p>
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className="btn btn-secondary" onClick={() => ref.current.close()}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={() => onSave({ preferences })}>
          Save choices
        </button>
      </div>
    </dialog>
  );
}

export default function CookieBanner() {
  const { consent, save, editing, setEditing } = useConsent();

  return (
    <>
      {consent === null && !editing && (
        <section className={styles.banner} data-cookie-banner aria-label="Cookie consent">
          <p>
            We use necessary cookies to run the site. With your permission we also remember your
            recent searches. <Link to="/privacy">Read about cookies</Link>
          </p>
          <div className={styles.actions}>
            <button type="button" className="btn btn-link" onClick={() => setEditing(true)}>
              Choose
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => save({ preferences: false })}>
              Only necessary
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => save({ preferences: true })}>
              Accept all
            </button>
          </div>
        </section>
      )}
      {editing && (
        <Preferences
          initial={consent?.preferences ?? false}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
