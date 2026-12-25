import { createContext, useContext } from "react";

export const ConsentContext = createContext(null);
export const useConsent = () => useContext(ConsentContext);

const COOKIE = "cookie_consent";
const RECENT = "recent_searches";
const HALF_YEAR = 60 * 60 * 24 * 180;

/** null = not answered yet, otherwise { preferences: boolean } */
export function readConsent() {
  const match = document.cookie.match(/(?:^|; )cookie_consent=(all|necessary)/);
  return match ? { preferences: match[1] === "all" } : null;
}

export function writeConsent({ preferences }) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${preferences ? "all" : "necessary"}; Max-Age=${HALF_YEAR}; Path=/; SameSite=Lax${secure}`;
  if (!preferences) localStorage.removeItem(RECENT);
}

export function readRecentSearches() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT) || "[]");
    const today = new Date().toISOString().slice(0, 10);
    return Array.isArray(list) ? list.filter((s) => s.departure >= today) : [];
  } catch {
    return [];
  }
}

/** Stored only with the visitor's permission. */
export function rememberSearch(search) {
  if (!readConsent()?.preferences) return;
  const rest = readRecentSearches().filter((s) => s.url !== search.url);
  localStorage.setItem(RECENT, JSON.stringify([search, ...rest].slice(0, 3)));
}
