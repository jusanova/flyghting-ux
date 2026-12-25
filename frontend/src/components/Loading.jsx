import layout from "../pages/styles/PageLayout.module.css";

export default function Loading({ children = "Loading…" }) {
  return (
    <div className={layout.state} role="status">
      <div className={layout.spinner} aria-hidden="true" />
      {children}
    </div>
  );
}
