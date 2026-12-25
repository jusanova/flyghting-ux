import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { metaFor } from "./meta";

function setMeta(attr, key, content) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.append(tag);
  }
  tag.setAttribute("content", content);
}

/** Keeps the head in step with client-side navigation. The first load comes prerendered. */
export default function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = metaFor(pathname);
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", meta.index ? "index, follow" : "noindex");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = new URL(meta.path, canonical.href).href;
  }, [pathname]);

  return null;
}
