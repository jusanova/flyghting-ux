import { useEffect, useState } from "react";

import { suggestAirports } from "../api/airports";

/** City name for an IATA code; free text (city, country) is returned as it is. */
export function usePlaceName(place) {
  const [found, setFound] = useState(null);

  useEffect(() => {
    if (!/^[a-z]{3}$/i.test(place)) return;
    const controller = new AbortController();
    suggestAirports(place, 1, controller.signal)
      .then((res) => {
        const airport = res.data[0];
        if (airport?.iata === place.toUpperCase()) setFound({ place, airport });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [place]);

  if (found?.place === place) return { label: `${found.airport.city} (${found.airport.iata})`, ...found.airport };
  return { label: /^[a-z]{3}$/i.test(place) ? place.toUpperCase() : place };
}
