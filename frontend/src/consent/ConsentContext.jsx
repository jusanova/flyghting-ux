import { useCallback, useEffect, useMemo, useState } from "react";

import { ConsentContext, readConsent, writeConsent } from "./useConsent";

export function ConsentProvider({ children }) {
  // undefined until the cookie has been read in the browser (prerendered HTML has no banner)
  const [consent, setConsent] = useState(undefined);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(readConsent());
  }, []);

  const save = useCallback((next) => {
    writeConsent(next);
    setConsent(next);
    setEditing(false);
  }, []);

  const value = useMemo(() => ({ consent, save, editing, setEditing }), [consent, save, editing]);
  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}
