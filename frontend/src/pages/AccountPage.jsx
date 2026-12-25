import { useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";

import { apiFieldErrors, apiMessage } from "../api/errors";
import { safeNext, useAuth } from "../auth/useAuth";
import Field from "../components/Field";
import layout from "./styles/PageLayout.module.css";
import styles from "./styles/AccountPage.module.css";

function validate(isNew, form) {
  const errors = {};
  if (isNew && !form.fullName.trim()) errors.fullName = "Enter your name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
    errors.email = "Enter an email address like name@example.com.";
  }
  if (!form.password) errors.password = "Enter your password.";
  else if (isNew && (form.password.length < 10 || form.password.length > 64)) {
    errors.password = "Use 10 to 64 characters.";
  }
  return errors;
}

export default function AccountPage({ mode }) {
  const isNew = mode === "register";
  const { user, sessionEnded, signIn } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const formRef = useRef(null);

  const next = params.get("next");
  if (user) return <Navigate to={safeNext(next)} replace />;

  const setField = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((x) => ({ ...x, [name]: undefined }));
  };

  const showErrors = (found) => {
    setErrors(found);
    const first = ["fullName", "email", "password"].find((name) => found[name]);
    formRef.current?.elements[first]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    const found = validate(isNew, form);
    if (Object.keys(found).length) return showErrors(found);

    setBusy(true);
    try {
      await signIn(mode, isNew ? form : { email: form.email, password: form.password });
    } catch (err) {
      const fromServer = apiFieldErrors(err);
      if (Object.keys(fromServer).length) showErrors(fromServer);
      else setMessage(apiMessage(err, "Something went wrong. Please try again."));
      setBusy(false);
    }
  };

  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";
  const notice = sessionEnded
    ? "Your session has ended. Sign in again to continue."
    : next && "Sign in to continue. Your choice is saved.";

  return (
    <div className={`${layout.container} ${layout.content} ${styles.wrap}`}>
      <h1>{isNew ? "Create an account" : "Sign in"}</h1>
      <p className={layout.lead}>
        {isNew ? "You need an account to book flights and see your trips." : "Welcome back."}
      </p>

      {notice && <p className="notice">{notice}</p>}
      <div role="alert">{message && <p className="notice notice-error">{message}</p>}</div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className={styles.form}>
        {isNew && (
          <Field label="Full name" name="fullName" autoComplete="name" value={form.fullName} onChange={setField} error={errors.fullName} required />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={setField} error={errors.email} required />
        <Field
          label="Password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          hint={isNew ? "10 to 64 characters. A short sentence is easy to remember." : undefined}
          value={form.password}
          onChange={setField}
          error={errors.password}
          required
        />
        <label className={styles.show}>
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Show password
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Please wait…" : isNew ? "Create account" : "Sign in"}
        </button>
      </form>

      <p>
        {isNew ? "Already have an account? " : "New to Flyghting? "}
        <Link to={(isNew ? "/login" : "/register") + suffix} className={styles.inline}>
          {isNew ? "Sign in" : "Create an account"}
        </Link>
      </p>
      {isNew && (
        <p className={styles.small}>
          We store your password only as a one-way hash, so nobody can read it, including our staff.{" "}
          <Link to="/privacy" className={styles.inline}>
            How we use your data
          </Link>
        </p>
      )}
    </div>
  );
}
