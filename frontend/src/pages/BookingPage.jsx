import { Check, Clock, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import {
  addItemToBooking,
  cancelBooking,
  getBookingById,
  removeItemFromBooking,
} from "../api/bookings";
import { getCountries } from "../api/countries";
import { apiFieldErrors, apiMessage } from "../api/errors";
import { createPassenger, getPassengers } from "../api/passengers";
import { initiatePayment } from "../api/payments";
import ConfirmDialog from "../components/ConfirmDialog";
import Field from "../components/Field";
import Loading from "../components/Loading";
import Steps from "../components/Steps";
import { formatShortDate, formatTime, toIsoDate } from "../utils/dates";
import { formatPrice } from "../utils/money";

import layout from "./styles/PageLayout.module.css";
import styles from "./styles/BookingPage.module.css";

const EMPTY_FORM = {
  firstname: "",
  lastname: "",
  dateOfBirth: "",
  gender: "",
  countryId: "",
  passportNumber: "",
  documentExpDate: "",
};

const REQUIRED = {
  firstname: "Enter the first name.",
  lastname: "Enter the last name.",
  dateOfBirth: "Enter the date of birth.",
  gender: "Select an option.",
  countryId: "Select a country.",
  passportNumber: "Enter the passport number.",
  documentExpDate: "Enter the expiry date.",
};

const GENDERS = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
  ["NONE", "Prefer not to say"],
];

const STATUS = {
  PENDING: ["statusPending", "Waiting for payment"],
  CONFIRMED: ["statusConfirmed", "Confirmed"],
  COMPLETED: ["statusConfirmed", "Completed"],
  CANCELED: ["statusCanceled", "Canceled"],
};

/** "yyyy-MM-dd" -> "dd/MM/yyyy" expected by the API. */
const toApiDate = (iso) => iso.split("-").reverse().join("/");

function validate(form, today) {
  const errors = {};
  for (const [name, message] of Object.entries(REQUIRED)) {
    if (!String(form[name]).trim()) errors[name] = message;
  }
  if (!errors.passportNumber && !/^[A-Z0-9]{6,9}$/.test(form.passportNumber.trim())) {
    errors.passportNumber = "Use 6 to 9 letters or digits.";
  }
  if (!errors.dateOfBirth && form.dateOfBirth > today) {
    errors.dateOfBirth = "The date of birth cannot be in the future.";
  }
  if (!errors.documentExpDate && form.documentExpDate < today) {
    errors.documentExpDate = "This document has expired.";
  }
  return errors;
}

/** Items of one passenger together, flights in time order. */
function groupByPassenger(items) {
  const groups = new Map();
  for (const item of [...items].sort((a, b) => a.departureTime.localeCompare(b.departureTime))) {
    const name = `${item.firstname} ${item.lastname}`;
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups];
}

function TimeLeft({ seconds, onExpire }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds, onExpire]);

  const minutes = Math.ceil(left / 60);
  return (
    <p className={`notice ${styles.timer}`}>
      <Clock size={20} aria-hidden="true" />
      <span>
        We hold your seats for {minutes} more {minutes === 1 ? "minute" : "minutes"}. Pay before then to keep them.
      </span>
    </p>
  );
}

function BookingPage() {
  const { bookingId } = useParams();
  const [params] = useSearchParams();

  const [booking, setBooking] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [countries, setCountries] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const formRef = useRef(null);
  const today = toIsoDate(new Date());

  const refresh = useCallback(async () => {
    const res = await getBookingById(bookingId);
    setBooking(res.data);
  }, [bookingId]);

  const reload = useCallback(() => {
    refresh().catch(() => {});
  }, [refresh]);

  useEffect(() => {
    let active = true;
    Promise.all([getBookingById(bookingId), getPassengers(), getCountries()])
      .then(([b, p, c]) => {
        if (!active) return;
        setBooking(b.data);
        setPassengers(p.data);
        setCountries([...c.data].sort((x, y) => x.name.localeCompare(y.name)));
      })
      .catch((err) => {
        if (active) setLoadError(apiMessage(err, "We couldn't load this booking."));
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  if (loadError) {
    return (
      <div className={`${layout.container} ${layout.content}`}>
        <h1>Booking not available</h1>
        <p className={layout.lead}>{loadError}</p>
        <Link to="/bookings">See my bookings</Link>
      </div>
    );
  }
  if (!booking) return <Loading>Loading booking…</Loading>;

  const items = booking.items ?? [];
  const groups = groupByPassenger(items);
  const isPending = booking.status === "PENDING";
  const [statusClass, statusText] = STATUS[booking.status];
  const reference = String(booking.id).slice(0, 8).toUpperCase();
  const fromUrl = (params.get("flights") ?? "").split(",").map(Number).filter(Boolean);
  const flightIds = fromUrl.length ? fromUrl : [...new Set(items.map((i) => i.flightId))];
  const booked = new Set(groups.map(([name]) => name));
  const available = passengers.filter((p) => !booked.has(`${p.firstname} ${p.lastname}`));

  const run = async (name, action, fallback) => {
    setBusy(name);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage({ error: true, text: apiMessage(err, fallback) });
      reload();
    } finally {
      setBusy(null);
    }
  };

  const setField = (name, transform = (v) => v) => (e) => {
    const value = transform(e.target.value);
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const showFieldErrors = (errors) => {
    setFieldErrors(errors);
    const first = Object.keys(EMPTY_FORM).find((name) => errors[name]);
    formRef.current?.elements[first]?.focus();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const errors = validate(form, today);
    if (Object.keys(errors).length) {
      setMessage(null);
      showFieldErrors(errors);
      return;
    }
    setBusy("create");
    setMessage(null);
    try {
      const { data } = await createPassenger({
        ...form,
        countryId: Number(form.countryId),
        dateOfBirth: toApiDate(form.dateOfBirth),
        documentExpDate: toApiDate(form.documentExpDate),
      });
      setPassengers((prev) => [data, ...prev.filter((p) => p.id !== data.id)]);
      setSelectedId(data.id);
      setForm(EMPTY_FORM);
      setFieldErrors({});
      setMessage({ text: `${data.firstname} ${data.lastname} is saved and selected. Now add them to the booking.` });
    } catch (err) {
      const serverErrors = apiFieldErrors(err);
      if (Object.keys(serverErrors).length) showFieldErrors(serverErrors);
      else setMessage({ error: true, text: apiMessage(err, "Couldn't save the passenger.") });
    } finally {
      setBusy(null);
    }
  };

  const handleAdd = () =>
    run(
      "add",
      async () => {
        for (const flightId of flightIds) {
          await addItemToBooking(bookingId, { flightId, passengerId: selectedId, currency: "EUR" });
        }
        setSelectedId(null);
        await refresh();
        setMessage({ text: "Passenger added. You can add another one or pay." });
      },
      "Couldn't add the passenger."
    );

  const handleRemove = (name, list) =>
    run(
      "remove",
      async () => {
        for (const item of list) await removeItemFromBooking(bookingId, item.id);
        await refresh();
        setMessage({ text: `${name} was removed from the booking.` });
      },
      "Couldn't remove the passenger."
    );

  const handlePay = () =>
    run(
      "pay",
      async () => {
        await initiatePayment(bookingId);
        await refresh();
        setMessage({ text: "Payment successful. Your booking is confirmed." });
        window.scrollTo(0, 0);
      },
      "Payment failed. Please try again."
    );

  const handleCancel = () => {
    setConfirming(false);
    run(
      "cancel",
      async () => {
        await cancelBooking(bookingId);
        await refresh();
      },
      "Couldn't cancel the booking."
    );
  };

  const field = (name, label, props = {}) => (
    <Field
      label={label}
      name={name}
      value={form[name]}
      onChange={setField(name)}
      error={fieldErrors[name]}
      required
      {...props}
    />
  );

  return (
    <>
      <section className={styles.hero} aria-label="Booking status">
        <div className={layout.container}>
          {isPending && <Steps current={items.length ? 3 : 2} />}
          <h1 className={styles.heroTitle}>{isPending ? "Complete your booking" : "Your booking"}</h1>
          <p className={styles.heroMeta}>
            Reference <strong>{reference}</strong>{" "}
            <span className={`${styles.status} ${styles[statusClass]}`}>{statusText}</span>
          </p>
        </div>
      </section>

      <div className={`${layout.container} ${styles.layout}`}>
        <div className={styles.mainCol}>
          <div role="status" className={message ? undefined : "sr-only"}>
            {message && (
              <p className={`notice ${message.error ? "notice-error" : "notice-success"}`}>{message.text}</p>
            )}
          </div>

          {isPending && booking.expiresInSeconds != null && (
            <TimeLeft key={booking.expiresInSeconds} seconds={booking.expiresInSeconds} onExpire={reload} />
          )}

          {isPending && flightIds.length === 0 && (
            <section className={styles.card}>
              <h2>No flight selected</h2>
              <p className={styles.muted}>Start with a search and choose a flight first.</p>
              <Link to="/" className="btn btn-primary">
                Search flights
              </Link>
            </section>
          )}

          {isPending && flightIds.length > 0 && (
            <>
              <section className={styles.card} aria-labelledby="who">
                <div>
                  <h2 id="who">Who is flying?</h2>
                  <p className={styles.muted}>
                    {available.length
                      ? `Choose a saved passenger to add to ${flightIds.length > 1 ? "both flights" : "the flight"}.`
                      : "Fill in the form below to save a passenger."}
                  </p>
                </div>

                {available.length > 0 && (
                  <>
                    <fieldset className={styles.passengerFieldset}>
                      <legend className="sr-only">Saved passengers</legend>
                      <div className={styles.passengerList}>
                        {available.map((p) => (
                          <label
                            key={p.id}
                            className={`${styles.passengerItem} ${p.id === selectedId ? styles.passengerItemActive : ""}`}
                          >
                            <input
                              type="radio"
                              name="passenger"
                              checked={p.id === selectedId}
                              onChange={() => setSelectedId(p.id)}
                            />
                            <span className={styles.passengerName}>
                              {p.firstname} {p.lastname}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <button type="button" className="btn btn-primary" disabled={!selectedId || busy} onClick={handleAdd}>
                      {busy === "add" ? "Adding…" : "Add to booking"}
                    </button>
                  </>
                )}
              </section>

              <form ref={formRef} className={styles.card} onSubmit={handleCreate} noValidate aria-labelledby="new">
                <div>
                  <h2 id="new">New passenger</h2>
                  <p className={styles.muted}>
                    Enter the details exactly as in the travel document. All fields are required.
                  </p>
                </div>
                <div className={styles.formGrid}>
                  {field("firstname", "First name", { autoComplete: "given-name" })}
                  {field("lastname", "Last name", { autoComplete: "family-name" })}
                  {field("dateOfBirth", "Date of birth", { type: "date", max: today, autoComplete: "bday" })}
                  {field("gender", "Gender", {
                    as: "select",
                    children: [
                      <option key="" value="">
                        Select
                      </option>,
                      ...GENDERS.map(([value, text]) => (
                        <option key={value} value={value}>
                          {text}
                        </option>
                      )),
                    ],
                  })}
                  {field("countryId", "Nationality", {
                    as: "select",
                    children: [
                      <option key="" value="">
                        Select country
                      </option>,
                      ...countries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      )),
                    ],
                  })}
                  {field("passportNumber", "Passport number", {
                    hint: "6 to 9 letters or digits",
                    onChange: setField("passportNumber", (v) => v.toUpperCase()),
                    autoComplete: "off",
                  })}
                  {field("documentExpDate", "Document expiry date", { type: "date", min: today })}
                </div>
                <button type="submit" className="btn btn-secondary" disabled={Boolean(busy)}>
                  {busy === "create" ? "Saving…" : "Save passenger"}
                </button>
              </form>
            </>
          )}

          {!isPending && (
            <section className={`${styles.card} ${styles.confirmed}`}>
              {booking.status === "CANCELED" ? (
                <>
                  <span className={`${styles.confirmedIcon} ${styles.canceledIcon}`}>
                    <X size={28} aria-hidden="true" />
                  </span>
                  <h2>This booking is no longer active</h2>
                  <p>
                    It was canceled, or it was not paid within 30 minutes. The seats are free again.
                  </p>
                </>
              ) : (
                <>
                  <span className={styles.confirmedIcon}>
                    <Check size={28} aria-hidden="true" />
                  </span>
                  <h2>You are all set</h2>
                  <p>Booking {reference} is confirmed. You can find it under My bookings.</p>
                </>
              )}
              <Link to="/bookings" className="btn btn-secondary">
                See my bookings
              </Link>
            </section>
          )}
        </div>

        <aside className={styles.sideCol} aria-label="Booking summary">
          <section className={`${styles.card} ${styles.summary}`}>
            <h2>Booking summary</h2>

            {groups.length === 0 ? (
              <p className={styles.muted}>No passengers added yet.</p>
            ) : (
              groups.map(([name, list]) => (
                <div key={name}>
                  <div className={styles.groupHead}>
                    <h3 className={styles.itemName}>{name}</h3>
                    {isPending && (
                      <button
                        type="button"
                        className={styles.removeBtn}
                        disabled={Boolean(busy)}
                        onClick={() => handleRemove(name, list)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Remove<span className="sr-only"> {name}</span>
                      </button>
                    )}
                  </div>
                  <ul className={styles.items}>
                    {list.map((item) => (
                      <li key={item.id} className={styles.item}>
                        <div>
                          <span>
                            {item.originCity} to {item.destinationCity}
                          </span>
                          <span className={styles.itemFlight}>
                            {formatShortDate(item.departureTime)}, {formatTime(item.departureTime)}, {item.flightNumber}
                          </span>
                          {item.ticketNumber && (
                            <span className={styles.itemFlight}>Ticket {item.ticketNumber}</span>
                          )}
                        </div>
                        <span className={styles.itemPrice}>{formatPrice(item.price, item.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}

            <div className={styles.totalRow}>
              <span>Total</span>
              <span className={styles.total}>{formatPrice(booking.total ?? 0)}</span>
            </div>

            {isPending && (
              <>
                <button
                  type="button"
                  className="btn btn-accent"
                  disabled={items.length === 0 || Boolean(busy)}
                  onClick={handlePay}
                >
                  {busy === "pay" ? "Processing…" : "Pay and confirm"}
                </button>
                <p className={styles.secureNote}>
                  {items.length ? "Demo payment: no card is needed or charged." : "Add a passenger to continue."}
                </p>
              </>
            )}
            {booking.status !== "CANCELED" && (
              <button type="button" className={styles.removeBtn} disabled={Boolean(busy)} onClick={() => setConfirming(true)}>
                Cancel this booking
              </button>
            )}
          </section>
        </aside>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Cancel this booking?"
          text="The seats will be released and this cannot be undone."
          confirmLabel="Cancel booking"
          cancelLabel="Keep booking"
          onConfirm={handleCancel}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}

export default BookingPage;
