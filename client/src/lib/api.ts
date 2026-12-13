import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

// withCredentials lets the browser send the httpOnly refresh cookie
export const api = axios.create({ baseURL, withCredentials: true });

// The access token lives in memory only (not localStorage), so XSS can't steal it from storage
let accessToken: string | null = null;
export const setAccessToken = (t: string | null) => {
  accessToken = t;
 
};
export const getAccessToken = () => accessToken;
let onAuthFailure: (() => void) | null = null;
export const setAuthFailureHandler = (fn: () => void) => {
  onAuthFailure = fn;
};

// ONE shared in-flight refresh. Your server rotates refresh tokens, and reusing an
// old one revokes ALL sessions, so two parallel refreshes would log you out.
let refreshPromise: Promise<string> | null = null;
export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= axios
    .post<{ accessToken: string }>(`${baseURL}/auth/refresh`, null, { withCredentials: true })
    .then((res) => {
      setAccessToken(res.data.accessToken);
      return res.data.accessToken;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh"];

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const skip = NO_REFRESH.some((p) => original?.url?.startsWith(p));

    if (error.response?.status === 401 && original && !original._retry && !skip) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original); // replay the failed request
      } catch {
        setAccessToken(null);
        onAuthFailure?.();
      }
    }
    return Promise.reject(error);
  }
);

// Turns any error into a readable message, using your server's { error: { message } } shape
export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error?.message ?? err.message;
  }
  return err instanceof Error ? err.message : "Something went wrong";
}