import { fetch } from "expo/fetch";
import * as Network from "expo-network";

const baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL!;

/**
 * Free hosting tiers (Render's free web service in particular) spin the server
 * down when idle. The first request after that wakes it, and the cold start can
 * take the better part of a minute. So requests get a generous ceiling rather
 * than a snappy one — a premature abort here just looks like a broken app.
 */
export const REQUEST_TIMEOUT_MS = 100_000;

export type ApiErrorKind =
  /** Device has no usable network connection. */
  | "offline"
  /** Request exceeded REQUEST_TIMEOUT_MS. */
  | "timeout"
  /** Connection failed — server asleep, unreachable, or DNS/TLS failure. */
  | "unreachable"
  /** Server answered with a non-2xx status. */
  | "http";

export class ApiError extends Error {
  constructor(
    message: string,
    public kind: ApiErrorKind,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** True when simply trying again is the sensible remedy. */
  get isRetryable(): boolean {
    return this.kind !== "http" || (this.status ?? 0) >= 500;
  }
}

/** Narrow an unknown caught value to ApiError without instanceof pitfalls. */
export function asApiError(err: unknown): ApiError | null {
  return err instanceof ApiError ? err : null;
}

async function isOffline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    // isInternetReachable is undefined on some platforms — only trust an
    // explicit false, then fall back to isConnected.
    if (state.isInternetReachable === false) return true;
    return state.isConnected === false;
  } catch {
    // If we can't tell, assume online and let the request itself decide.
    return false;
  }
}

// The API is account-free: no cookies, no credentials, no auth headers.
const request = async <T>(
  url: string,
  options: { method?: string; body?: string } = {}
): Promise<T> => {
  if (!baseUrl) {
    throw new ApiError(
      "The app isn't configured with a backend address. Set EXPO_PUBLIC_BACKEND_URL.",
      "unreachable"
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${url}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: controller.signal,
    });
  } catch (err) {
    // Distinguish "no signal" from "server asleep" from "we gave up waiting":
    // each needs a different message and a different remedy.
    if (await isOffline()) {
      throw new ApiError(
        "You're offline. Saved stories still work — reconnect to search.",
        "offline"
      );
    }
    if ((err as Error)?.name === "AbortError") {
      throw new ApiError("The server took too long to respond.", "timeout");
    }
    throw new ApiError(
      "Couldn't reach the server. It may be waking up from sleep.",
      "unreachable"
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return undefined as T;

  let json: any;
  try {
    json = await response.json();
  } catch {
    throw new ApiError(
      response.ok
        ? "The server sent a response we couldn't read."
        : `The server returned an error (HTTP ${response.status}).`,
      "http",
      response.status
    );
  }

  if (!response.ok) {
    throw new ApiError(
      json?.error?.message ?? `HTTP ${response.status}`,
      "http",
      response.status,
      json?.error?.code
    );
  }

  if (json?.data !== undefined) return json.data as T;
  return json as T;
};

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: any) =>
    request<T>(url, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(url: string, body: any) =>
    request<T>(url, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" }),
  patch: <T>(url: string, body: any) =>
    request<T>(url, { method: "PATCH", body: JSON.stringify(body) }),
};

/**
 * Cheap liveness probe against /health. Lets the UI tell "the backend is asleep
 * and warming up" apart from "something is actually broken".
 */
export async function pingBackend(timeoutMs = 8_000): Promise<boolean> {
  if (!baseUrl) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/health`, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
