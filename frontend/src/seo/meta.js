import { findRoute } from "../data/routes";

const SITE = "Flyghting";

const PAGES = {
  "/": {
    title: "Flyghting | Find and book flights in minutes",
    description:
      "Search one-way and round-trip flights, see only the days your route really flies, and book for all passengers in one place.",
  },
  "/flights": {
    title: "Flight destinations from Riga | Flyghting",
    description:
      "Compare popular flight routes from Riga to Stockholm, Paris, Barcelona and other European cities, with the lowest fares.",
  },
  "/privacy": {
    title: "Privacy and cookies | Flyghting",
    description:
      "Which data Flyghting stores, why it is needed, how passwords are protected and how to change your cookie choices.",
  },
  "/login": { title: "Sign in | Flyghting", description: "Sign in to manage your flight bookings." },
  "/register": {
    title: "Create an account | Flyghting",
    description: "Create a free Flyghting account to book flights and see your trips.",
  },
};

const PRIVATE = [
  [/^\/search\//, "Flight results"],
  [/^\/bookings\/./, "Your booking"],
  [/^\/bookings\/?$/, "My bookings"],
  [/^\/admin/, "Administration"],
];

/** Title, description and indexing rule for a path. Used in the browser and by the prerender script. */
export function metaFor(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (PAGES[path]) return { path, index: path !== "/login" && path !== "/register", ...PAGES[path] };

  const route = path.startsWith("/flights/") && findRoute(path.slice("/flights/".length));
  if (route) {
    return {
      path,
      index: true,
      title: `Flights from ${route.from.city} to ${route.to.city} from €${route.priceFrom} | ${SITE}`,
      description: `Direct flights from ${route.from.city} (${route.from.iata}) to ${route.to.city} (${route.to.iata}), ${route.to.country}. Fares from €${route.priceFrom}. Check flight days and book online.`,
    };
  }

  const page = PRIVATE.find(([pattern]) => pattern.test(path));
  return {
    path,
    index: false,
    title: `${page ? page[1] : "Page not found"} | ${SITE}`,
    description: "Flyghting flight search and booking.",
  };
}

export function breadcrumbsFor(pathname) {
  const path = pathname.replace(/\/+$/, "");
  const home = { label: "Home", to: "/" };
  const route = path.startsWith("/flights/") && findRoute(path.slice("/flights/".length));
  if (route) {
    return [home, { label: "Destinations", to: "/flights" }, { label: `${route.from.city} to ${route.to.city}`, to: path }];
  }
  if (/^\/bookings\/./.test(path)) {
    return [home, { label: "My bookings", to: "/bookings" }, { label: "Booking", to: path }];
  }
  const labels = {
    "/flights": "Destinations",
    "/privacy": "Privacy and cookies",
    "/login": "Sign in",
    "/register": "Create an account",
    "/bookings": "My bookings",
    "/admin": "Administration",
  };
  if (labels[path]) return [home, { label: labels[path], to: path }];
  if (path.startsWith("/search/")) return [home, { label: "Flight results", to: path }];
  return null;
}
