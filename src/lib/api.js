import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";
let accessToken = null;
let refreshPromise = null;

export const api = axios.create({ baseURL, withCredentials: true });
const refreshClient = axios.create({ baseURL, withCredentials: true });

export function setAccessToken(token) {
  accessToken = token || null;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status !== 401 ||
      original?._retried ||
      original?.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }
    original._retried = true;
    refreshPromise ??= refreshClient
      .post("/auth/refresh")
      .then(({ data }) => {
        setAccessToken(data.data.accessToken);
        return data.data.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
    try {
      const token = await refreshPromise;
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch {
      setAccessToken(null);
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(error);
    }
  },
);

export function apiMessage(error, fallback = "Something went wrong") {
  return error.response?.data?.message ?? fallback;
}
