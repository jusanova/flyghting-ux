import http from "./http";

export const getWeather = (iata, signal) => http.get(`/weather/${iata}`, { signal });
