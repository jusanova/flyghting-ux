import { Navigate, Outlet, useLocation } from "react-router-dom";

import Loading from "../components/Loading";
import NotFoundPage from "../pages/NotFoundPage";
import { useAuth } from "./useAuth";

/** Protected routes. The server checks the same rules again for every request. */
export default function RequireAuth({ role }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();

  if (user === undefined) return <Loading>Checking your session…</Loading>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (role && user.role !== role) return <NotFoundPage />;
  return <Outlet />;
}
