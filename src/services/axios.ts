import type { AxiosInstance } from "axios";
import axios from "axios";
import Cookies from "js-cookie";
export const api: AxiosInstance = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("accessToken");
  if (token && config.headers) {
    (config.headers as Record<string, string>)["Authorization"] = token;
  }
  return config;
});
