import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getWeather } from "../api/weather";
import styles from "./Weather.module.css";

const ICONS = {
  Clear: Sun,
  Clouds: Cloud,
  Rain: CloudRain,
  Drizzle: CloudDrizzle,
  Snow: CloudSnow,
  Thunderstorm: CloudLightning,
  Mist: CloudFog,
  Fog: CloudFog,
  Haze: CloudFog,
};

/** Current weather at the destination, with loading and error states. */
export default function Weather({ iata, city }) {
  const [state, setState] = useState({ key: null });
  const [attempt, setAttempt] = useState(0);
  const key = `${iata}-${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    getWeather(iata, controller.signal)
      .then((res) => setState({ key, data: res.data }))
      .catch((err) => {
        if (err.name !== "CanceledError") setState({ key, failed: true });
      });
    return () => controller.abort();
  }, [iata, key]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const loading = state.key !== key;
  const Icon = ICONS[state.data?.condition] ?? CloudSun;

  return (
    <section className={styles.weather} aria-label={`Weather in ${city}`} aria-busy={loading}>
      <Icon size={30} aria-hidden="true" />
      {loading ? (
        <p role="status">Loading the weather in {city}…</p>
      ) : state.failed ? (
        <p role="status">
          The weather in {city} is not available right now.{" "}
          <button type="button" className="btn-text" onClick={retry}>
            Try again
          </button>
        </p>
      ) : (
        <p>
          <strong>
            {city} now: {state.data.temperature}°C, {state.data.description}
          </strong>
          <span>
            Feels like {state.data.feelsLike}°C, wind {state.data.windSpeed} m/s. Source: OpenWeather
          </span>
        </p>
      )}
    </section>
  );
}
