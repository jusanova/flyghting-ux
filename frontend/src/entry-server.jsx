import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";

import App from "./App";
import { ROUTES } from "./data/routes";
import { breadcrumbsFor, metaFor } from "./seo/meta";

export const PUBLIC_PATHS = [
  "/",
  "/flights",
  ...ROUTES.map((r) => `/flights/${r.slug}`),
  "/privacy",
];

export { breadcrumbsFor, metaFor };

export function render(path) {
  return renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  );
}
