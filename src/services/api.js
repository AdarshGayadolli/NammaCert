import axios from "axios";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://trainingapi.nalaneel.com";

// The backend route that swaps a refresh token for a new access token.
// CHANGE THIS to match your backend's auth routes (e.g. "/auth/refresh-token").
const REFRESH_PATH = "/auth/refresh";

// Requests that must never trigger a token refresh
const NO_REFRESH_PATHS = ["/auth/login", "/auth/register", REFRESH_PATH];

// Shown instead of "Access token missing or malformed" / "jwt expired" etc.
const FRIENDLY_AUTH_MESSAGE =
  "Couldn't load the data right now. Please try again in a moment.";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ---------- token helpers ----------
// The session is only ever cleared by the Logout button, never automatically.

// localStorage can hold the text "undefined" or "null" if a value was missing at login
const readToken = (key) => {
  const value = localStorage.getItem(key);
  return value && value !== "undefined" && value !== "null" ? value : null;
};

const saveTokens = ({ accessToken, refreshToken }) => {
  if (accessToken) localStorage.setItem("accessToken", accessToken);
  if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
};

// Seconds until a JWT expires (null if it can't be read)
const secondsLeft = (token) => {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    return payload.exp ? payload.exp - Date.now() / 1000 : null;
  } catch {
    return null;
  }
};

// ---------- refresh (one call at a time, shared by all waiting requests) ----------

let refreshPromise = null;

const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = readToken("refreshToken");
      if (!refreshToken) throw new Error("No refresh token");

      // Plain axios (not `api`) so this call cannot loop back into the interceptors
      const res = await axios.post(
        `${BASE_URL}${REFRESH_PATH}`,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } }
      );

      const data = res?.data?.data || res?.data || {};
      if (!data.accessToken) throw new Error("No access token in refresh response");

      saveTokens(data); // the backend may also send a new refresh token
      return data.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

const isNoRefreshPath = (url = "") =>
  NO_REFRESH_PATHS.some((path) => url.includes(path));

// ---------- attach the token (renewing it just before it expires) ----------

api.interceptors.request.use(
  async (config) => {
    let token = readToken("accessToken");

    // Token about to expire (under 60 seconds left): renew it first, quietly.
    // If renewing fails, the old token is sent and the 401 handling below takes over.
    if (token && !isNoRefreshPath(config.url)) {
      const left = secondsLeft(token);
      if (left !== null && left < 60) {
        try {
          token = await refreshAccessToken();
        } catch {
          /* keep the old token */
        }
      }
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---------- on 401: renew once and retry; never log out or redirect ----------

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config || {};
    const status = error?.response?.status;

    // Wrong password on the login page etc.: leave the error as it is
    if (status !== 401 || isNoRefreshPath(original.url)) {
      return Promise.reject(error);
    }

    if (!original._retry) {
      original._retry = true;

      try {
        const newToken = await refreshAccessToken();
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        // fall through: keep the user logged in, just show a friendly message
      }
    }

    // Replace the server's token message ("Access token missing or malformed",
    // "jwt expired", ...) with a friendly one. Tokens are NOT removed and the
    // user is NOT sent to the login page.
    if (error.response) {
      error.response.data = {
        ...(error.response.data || {}),
        message: FRIENDLY_AUTH_MESSAGE,
      };
    }

    return Promise.reject(error);
  }
);

export default api;