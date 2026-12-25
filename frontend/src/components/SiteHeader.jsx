import { Menu, Plane, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import layout from "../pages/styles/PageLayout.module.css";

function SiteHeader() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname; // the menu closes by itself after navigation

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      document.getElementById("menu-button")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handleSignOut = async () => {
    navigate("/"); // leave private pages first, otherwise they would ask to sign in again
    await signOut().catch(() => {});
  };

  const link = ({ isActive }) => `${layout.navLink} ${isActive ? layout.navLinkActive : ""}`;

  return (
    <header className={layout.header}>
      <div className={`${layout.container} ${layout.headerInner}`}>
        <Link to="/" className={layout.logo} aria-label="Flyghting, home page">
          <span className={layout.logoMark}>
            <Plane size={18} aria-hidden="true" />
          </span>
          Flyghting
        </Link>

        <button
          type="button"
          id="menu-button"
          className={layout.menuBtn}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          Menu
        </button>

        <nav id="site-nav" aria-label="Main" className={`${layout.nav} ${open ? layout.navOpen : ""}`}>
          <NavLink to="/" end className={link}>
            Search flights
          </NavLink>
          <NavLink to="/flights" className={link}>
            Destinations
          </NavLink>
          {user && (
            <NavLink to="/bookings" className={link}>
              My bookings
            </NavLink>
          )}
          {user?.role === "ADMIN" && (
            <NavLink to="/admin" className={link}>
              Administration
            </NavLink>
          )}
          {user && (
            <>
              <span className={layout.userName}>{user.fullName}</span>
              <button type="button" className="btn btn-secondary btn-small" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          )}
          {user === null && (
            <>
              <NavLink to="/login" className={link}>
                Sign in
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-small">
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default SiteHeader;
