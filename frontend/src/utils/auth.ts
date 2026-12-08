import { API_URL } from "@/lib/config";

const TOKEN_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const USER_KEY = 'user';

export const TokenService = {
  getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },

  setTokens(access: string, refresh: string): void {
    localStorage.setItem(TOKEN_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },

  removeTokens(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getUser(): { id: number; username: string } | null {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  setUser(user: { id: number; username: string }): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
};

// True if the JWT's exp claim has passed (or is within 10 seconds).
const isExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000 < Date.now() + 10_000;
  } catch {
    return true;
  }
};

// Shared by concurrent callers: the backend rotates and blacklists refresh
// tokens, so two refreshes with the same token would fail the second one.
let refreshing: Promise<boolean> | null = null;

const refreshTokens = (): Promise<boolean> => {
  const refresh = TokenService.getRefreshToken();
  if (!refresh) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/api/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    })
      .then(async (response) => {
        if (!response.ok) {
          TokenService.removeTokens();
          return false;
        }
        const data = await response.json();
        TokenService.setTokens(data.access, data.refresh);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
};

// fetch() with the Bearer token. Refreshes the access token first if it has
// expired (some endpoints answer an expired token as anonymous instead of 401)
// and once more on a 401. If the refresh token is rejected too, logs out.
export const authFetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
  const send = () => {
    const headers = new Headers(init.headers);
    const token = TokenService.getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(url, { ...init, headers });
  };
  const token = TokenService.getAccessToken();
  if (token && isExpired(token)) await refreshTokens();
  const response = await send();
  if (response.status === 401 && (await refreshTokens())) return send();
  return response;
};
