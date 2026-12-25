import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";

import layout from "../pages/styles/PageLayout.module.css";
import Breadcrumbs from "./Breadcrumbs";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

export default function Layout() {
  const { pathname } = useLocation();
  const main = useRef(null);
  const previous = useRef(pathname);

  // After client-side navigation move focus to the new page, as a full page load would
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={layout.page}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" ref={main} tabIndex={-1} className={layout.main}>
        <Breadcrumbs />
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
