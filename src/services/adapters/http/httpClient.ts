import type { ApiErrorEnvelope } from "@/domain/types";

export class HttpApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly envelope?: ApiErrorEnvelope;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    status: number,
    code = "INTERNAL_ERROR",
    envelope?: ApiErrorEnvelope,
    options?: { isNetworkError?: boolean; isTimeout?: boolean },
  ) {
    super(message);
    this.name = "HttpApiError";
    this.status = status;
    this.code = code;
    this.envelope = envelope;
    this.isNetworkError = Boolean(options?.isNetworkError);
    this.isTimeout = Boolean(options?.isTimeout);
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isOffline(): boolean {
    return this.isNetworkError || this.isTimeout || this.status === 502 || this.status === 503 || this.status === 504;
  }
}

export interface ApiEventDetail {
  type: "unauthorized" | "forbidden" | "offline";
  path: string;
  status: number;
  message: string;
}

type ApiEventListener = (event: ApiEventDetail) => void;

const listeners = new Set<ApiEventListener>();

export function subscribeApiEvents(listener: ApiEventListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitApiEvent(event: ApiEventDetail): void {
  for (const listener of listeners) {
    listener(event);
  }
}

export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  getAuthToken?: () => string | null;
}

export function createHttpClient(options: HttpClientOptions) {
  const timeoutMs = options.timeoutMs ?? 10_000;

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers = new Headers(init.headers);
      if (!headers.has("Content-Type") && init.body) {
        headers.set("Content-Type", "application/json");
      }
      const token = options.getAuthToken?.();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const response = await fetch(`${options.baseUrl.replace(/\/$/, "")}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        let envelope: ApiErrorEnvelope | undefined;
        try {
          envelope = (await response.json()) as ApiErrorEnvelope;
        } catch {
          // non-JSON error body
        }
        const message = envelope?.error?.message ?? `Request failed with status ${response.status}`;
        const code =
          envelope?.error?.code ??
          (response.status === 401
            ? "UNAUTHORIZED"
            : response.status === 403
              ? "FORBIDDEN"
              : response.status === 404
                ? "NOT_FOUND"
                : "INTERNAL_ERROR");

        const error = new HttpApiError(message, response.status, code, envelope);

        // Emit unauthorized only for non-login requests so invalid credentials do not trigger session-expired banners
        if (error.isUnauthorized && !path.startsWith("/auth/login")) {
          emitApiEvent({ type: "unauthorized", path, status: response.status, message });
        } else if (error.isForbidden) {
          emitApiEvent({ type: "forbidden", path, status: response.status, message });
        } else if (error.isOffline) {
          emitApiEvent({ type: "offline", path, status: response.status, message });
        }

        throw error;
      }

      return (await response.json()) as T;
    } catch (err) {
      if (err instanceof HttpApiError) {
        throw err;
      }
      const isTimeout = err instanceof Error && err.name === "AbortError";
      const message = isTimeout
        ? "API request timed out. Please check your backend connection."
        : "API unreachable — try Demo Mode";
      const apiErr = new HttpApiError(message, 0, "INTERNAL_ERROR", undefined, {
        isNetworkError: !isTimeout,
        isTimeout,
      });
      emitApiEvent({ type: "offline", path, status: 0, message });
      throw apiErr;
    } finally {
      clearTimeout(timer);
    }
  }

  return { request };
}
