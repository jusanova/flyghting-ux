import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import layout from "../pages/styles/PageLayout.module.css";
import { breadcrumbsFor } from "../seo/meta";

export default function Breadcrumbs() {
  const crumbs = breadcrumbsFor(useLocation().pathname);
  if (!crumbs) return null;

  return (
    <nav aria-label="Breadcrumb" className={layout.container}>
      <ol className={layout.crumbs}>
        {crumbs.map((c, i) => (
          <li key={c.to}>
            {i < crumbs.length - 1 ? (
              <>
                <Link to={c.to}>{c.label}</Link>
                <ChevronRight size={14} aria-hidden="true" />
              </>
            ) : (
              <span aria-current="page">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
