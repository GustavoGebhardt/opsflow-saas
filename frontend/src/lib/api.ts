const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type ApiError = {
  code: string;
  message: string;
  fields?: Record<string, string>;
};

export class RequestError extends Error {
  status: number;
  payload: ApiError;

  constructor(status: number, payload: ApiError) {
    super(payload.message);
    this.status = status;
    this.payload = payload;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("opsflow.token");
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("opsflow.token", token);
  else localStorage.removeItem("opsflow.token");
}

/** Fired when the API rejects a token that was in use, so the session can end in one place. */
export const SESSION_EXPIRED = "opsflow:session-expired";

function reportExpiredSession(status: number) {
  if (status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
}

function authHeaders(init: RequestInit = {}): Headers {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { ...init, headers: authHeaders(init) });
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    reportExpiredSession(response.status);
    throw new RequestError(response.status, data ?? { code: "ERROR", message: "Falha na requisição." });
  }
  return data as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  const response = await fetch(`${API_URL}${path}`, { headers: authHeaders() });
  if (!response.ok) {
    reportExpiredSession(response.status);
    throw new RequestError(response.status, { code: "ERROR", message: "Não foi possível baixar o arquivo." });
  }
  return response.blob();
}
