import { Link } from "react-router-dom";

import { useConsent } from "../consent/useConsent";
import layout from "../pages/styles/PageLayout.module.css";

export default function SiteFooter() {
  const { setEditing } = useConsent();
  return (
    <footer className={layout.footer}>
      <div className={`${layout.container} ${layout.footerInner}`}>
        <p>Flyghting is a student project. Flights are sample data and no real tickets are sold.</p>
        <nav aria-label="Footer">
          <Link to="/flights">Destinations</Link>
          <Link to="/privacy">Privacy and cookies</Link>
          <button type="button" className="btn-text" onClick={() => setEditing(true)}>
            Cookie settings
          </button>
        </nav>
      </div>
    </footer>
  );
}
