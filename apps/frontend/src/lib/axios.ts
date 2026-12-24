import axios from "axios";

const axiosInstance = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_BACKEND_HOST ?? ""}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const getCookie = (name: string) => {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;

  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
};

let csrfRequest: Promise<unknown> | null = null;

/** Ask the backend for the CSRF cookie. Concurrent callers share one request. */
const issueCsrfToken = () => {
  csrfRequest ??= axiosInstance.get("/auth/csrf").finally(() => {
    csrfRequest = null;
  });
  return csrfRequest;
};

axiosInstance.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase();

  if (method && ["post", "put", "delete", "patch"].includes(method)) {
    // The auth routes are exempt from the CSRF protection and set the cookie themselves.
    if (!getCookie("CSRF_Token") && !config.url?.startsWith("/auth/")) await issueCsrfToken();

    const csrfToken = getCookie("CSRF_Token");

    if (csrfToken) {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }
  return config;
});

interface FailedRequest {
  resolve: (token: string | null) => void;
  reject: (err: unknown) => void;
}

let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // The token belongs to the session, so it goes stale when the session expires or changes.
    if (
      error.response?.status === 403 &&
      error.response.data?.message === "Invalid CSRF token." &&
      !originalRequest._csrfRetry
    ) {
      originalRequest._csrfRetry = true;
      await issueCsrfToken();
      return axiosInstance(originalRequest);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      const url = originalRequest.url ?? "";
      // If the failed request was refresh, login, or signup, do not attempt to refresh
      if (
        url.endsWith("/auth/refresh") ||
        url.endsWith("/auth/login") ||
        url.endsWith("/auth/signup")
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise<string | null>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return axiosInstance(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await axiosInstance.post("/auth/refresh");
        processQueue(null);
        isRefreshing = false;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        isRefreshing = false;

        if (typeof window !== "undefined") {
          window.location.href = "/auth/login";
        }

        return Promise.reject(refreshError);
      }
    }

    if (error.response) {
      const { status, data } = error.response;
      console.error(`API Error [${status}]:`, data);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
