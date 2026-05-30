import client from "./client";

export const authApi = {
  register: (data) => client.post("/auth/register", data),
  login: (data) => client.post("/auth/login", data),
  refreshToken: (refreshToken) =>
    client.post("/auth/refresh", { refresh_token: refreshToken }),
  getMe: () => client.get("/auth/me"),
  updateProfile: (data) => client.put("/auth/me", data),
};
