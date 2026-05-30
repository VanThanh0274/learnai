import { create } from "zustand";
import client from "@/api/client";

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem("user") || "null"),
  token: localStorage.getItem("token") || null,
  refreshToken: localStorage.getItem("refreshToken") || null,

  login: async (email, password) => {
    const { data } = await client.post("/auth/login", { email, password });
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("refreshToken", data.refresh_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    set({ token: data.access_token, refreshToken: data.refresh_token, user: data.user });
  },

  register: async (username, email, password) => {
    const { data } = await client.post("/auth/register", {
      username,
      email,
      password,
    });
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("refreshToken", data.refresh_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    set({ token: data.access_token, refreshToken: data.refresh_token, user: data.user });
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    set({ token: null, refreshToken: null, user: null });
  },

  loadUser: async () => {
    try {
      const { data } = await client.get("/auth/me");
      localStorage.setItem("user", JSON.stringify(data));
      set({ user: data });
    } catch {
      get().logout();
    }
  },

  updateUser: (user) => {
    localStorage.setItem("user", JSON.stringify(user));
    set({ user });
  },

  // Dùng nội bộ bởi API client interceptor
  doRefreshToken: async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) return null;
    try {
      const { data } = await client.post("/auth/refresh", {
        refresh_token: refreshToken,
      });
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("refreshToken", data.refresh_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      set({ token: data.access_token, refreshToken: data.refresh_token, user: data.user });
      return data.access_token;
    } catch {
      get().logout();
      return null;
    }
  },
}));

export default useAuthStore;
