import type { ApiErrorEnvelope } from "@/domain/types";

export class HttpApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly envelope?: ApiErrorEnvelope;

  constructor(message: string, status: number, code = "INTERNAL_ERROR", envelope?: ApiErrorEnvelope) {
    super(message);
    this.name = "HttpApiError";
    this.status = status;
    this.code = code;
    this.envelope = envelope;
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
        throw new HttpApiError(
          envelope?.error?.message ?? `Request failed with status ${response.status}`,
          response.status,
          envelope?.error?.code ?? "INTERNAL_ERROR",
          envelope,
        );
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  return { request };
}
