import { Link } from "react-router-dom";

import layout from "./styles/PageLayout.module.css";

export default function NotFoundPage() {
  return (
    <div className={`${layout.container} ${layout.content}`}>
      <h1>Page not found</h1>
      <p className={layout.lead}>The address may be mistyped, or the page may have moved.</p>
      <Link to="/" className="btn btn-primary">
        Search flights
      </Link>
    </div>
  );
}
