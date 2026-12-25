/**
 * Readable text from an API error. Validation errors arrive as
 * { message: { field: "text", ... } }, so objects are flattened, never rendered directly.
 */
export function apiMessage(err, fallback) {
  if (err && !err.response) return "We can't reach the server. Check your connection and try again.";
  const message = err?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  const parts = Object.values(apiFieldErrors(err));
  return parts.length ? parts.join(" ") : fallback;
}

/** Per-field validation messages ({ firstname: "..." }) or an empty object. */
export function apiFieldErrors(err) {
  const message = err?.response?.data?.message;
  return message && typeof message === "object" ? message : {};
}
