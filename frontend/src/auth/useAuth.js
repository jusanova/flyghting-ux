import { createContext, useContext } from "react";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Only addresses inside this site may be used after sign-in. */
export function safeNext(next) {
  return next && /^\/(?![/\\])/.test(next) ? next : "/bookings";
}
