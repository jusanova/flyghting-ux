import { useEffect, useRef } from "react";

import styles from "../pages/styles/BookingPage.module.css";

/** Asks before an action that cannot be undone. The safe choice gets the focus first. */
export default function ConfirmDialog({ title, text, confirmLabel, cancelLabel, onConfirm, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    ref.current.showModal();
    return () => opener?.focus?.();
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="confirm-title" aria-describedby="confirm-text" onClose={onClose}>
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-text">{text}</p>
      <div className={styles.dialogActions}>
        <button type="button" className="btn btn-secondary" onClick={() => ref.current.close()}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn-primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
