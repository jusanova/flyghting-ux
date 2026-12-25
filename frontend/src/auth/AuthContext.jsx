import { useCallback, useEffect, useMemo, useState } from "react";

import * as api from "../api/auth";
import { setSessionEndHandler } from "../api/http";
import { AuthContext } from "./useAuth";

/** `user`: undefined while loading, null for a guest, otherwise { id, email, fullName, role }. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    setSessionEndHandler(() => {
      setSessionEnded(true);
      setUser(null);
    });
    api
      .getMe()
      .then((res) => setUser(res.data || null))
      .catch(() => setUser(null));
  }, []);

  const signIn = useCallback(async (mode, payload) => {
    const res = await (mode === "register" ? api.register(payload) : api.login(payload));
    setSessionEnded(false);
    setUser(res.data);
  }, []);

  const signOut = useCallback(async () => {
    await api.logout();
    setSessionEnded(false);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, sessionEnded, signIn, signOut }),
    [user, sessionEnded, signIn, signOut]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
