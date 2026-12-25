import http from "./http";

export const getUsers = () => http.get("/admin/users");
export const getActivity = (limit = 50) => http.get("/admin/activity", { params: { limit } });
