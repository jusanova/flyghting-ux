import { useId } from "react";

/** Label, control, hint and error tied together for screen readers. */
export default function Field({ label, error, hint, as: Control = "input", children, ...props }) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
      <Control id={id} aria-invalid={error ? true : undefined} aria-describedby={described} {...props}>
        {children}
      </Control>
      {error && (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      )}
    </div>
  );
}
