import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "@fontsource-variable/inter";
import "./index.css";
import App from "./App.jsx";

const root = document.getElementById("root");
const path = window.location.pathname.replace(/\/+$/, "") || "/";
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Public pages arrive as ready HTML and are only "activated"; the rest is rendered here.
if (root.dataset.path === path) hydrateRoot(root, app);
else createRoot(root).render(app);
