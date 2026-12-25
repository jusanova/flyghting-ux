import axios from "axios";

// Same origin: the session cookie is sent by the browser, and axios copies the
// XSRF-TOKEN cookie into the X-XSRF-TOKEN header of every changing request.
const http = axios.create({ baseURL: "/api", timeout: 15000 });

let onSessionEnd = () => {};
export function setSessionEndHandler(handler) {
  onSessionEnd = handler;
}

http.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith("/auth/")) onSessionEnd();
  return Promise.reject(error);
});

export default http;
