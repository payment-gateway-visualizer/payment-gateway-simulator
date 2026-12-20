const BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";
export const WALLET_BASE =
  process.env.NEXT_PUBLIC_WALLET_URL || "http://localhost:8082";
export const SETTLEMENT_BASE =
  process.env.NEXT_PUBLIC_SETTLEMENT_URL || "http://localhost:8083";

export const SESSION_EXPIRED_EVENT = "pp:session-expired";

const MESSAGES: Record<string, string> = {
  EMAIL_TAKEN: "That email is already registered. Try signing in.",
  PHONE_TAKEN: "That phone number is already in use.",
  VALIDATION_FAILED: "Some details aren't valid. Please check and try again.",
  INVALID_CREDENTIALS: "Wrong email or password.",
  CUSTOMER_NOT_FOUND: "We couldn't find a customer with that email or phone number.",
  USER_DIRECTORY_UNAVAILABLE: "We can't look up customers right now. Please try again shortly.",
  INSUFFICIENT_FUNDS: "You don't have enough money in your wallet. Top up and try again.",
  REQUEST_NOT_PENDING: "This request has already been handled.",
  PAYMENT_REQUEST_NOT_FOUND: "We couldn't find that payment request.",
  RUN_IN_PROGRESS: "A settlement is already running. Try again in a moment.",
  CALLBACK_ENDPOINT_NOT_FOUND: "No callback URL registered yet.",
  INVALID_CALLBACK_URL: "This address is not allowed. Use a public https:// address.",
};

export interface UserSession {
  user: {
    role: string;
    name?: string;
    sessionEndsAt?: number;
  };
  expiresAt: number;
}

export const session = {
  get(): UserSession | null {
    try {
      const stored = localStorage.getItem("pp_session");

      if (!stored) return null;

      const saved = JSON.parse(stored) as UserSession;

      if (saved.expiresAt && Date.now() > saved.expiresAt) {
        localStorage.removeItem("pp_session");
        return null;
      }

      return saved;
    } catch {
      return null;
    }
  },

  set(value: UserSession): void {
    localStorage.setItem("pp_session", JSON.stringify(value));
  },

  async clear(): Promise<void> {
    localStorage.removeItem("pp_session");
    await fetch("/auth/logout", { method: "POST" }).catch(() => { });
  },
  // Full sign-out: visit our logout route, which also ends the auth server's session
  signOut(): void {
    localStorage.removeItem("pp_session");
    window.location.assign("/auth/logout");
  },
};

export const homeFor = (role?: string | null): string =>
  "/" + (role || "login").toLowerCase();

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  base?: string;
}

// The access token only lasts a minute. When a wallet call is turned away
// with a 401, get a new one and try again. Only one refresh runs at a time.
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch("/auth/refresh", { method: "POST" })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function api<T = unknown>(
  path: string,
  { method = "GET", body, base = BASE }: ApiOptions = {}
): Promise<T> {
  const unreachable = () =>
    new Error("Can't reach the server. Is the API running on " + base + "?");

  const send = () =>
    fetch(base + path, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response: Response;

  try {
    response = await send();
  } catch {
    throw unreachable();
  }

  if (
  response.status === 401 &&
  (base === WALLET_BASE || base === SETTLEMENT_BASE || path.startsWith("/api/v1/users"))
) {
    if (!(await refreshSession())) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      throw new Error("Your session has expired. Please sign in again.");
    }

    try {
      response = await send();
    } catch {
      throw unreachable();
    }
  }

  const data: Record<string, unknown> = await response
    .json()
    .catch(() => ({}));

  if (!response.ok) {
    const errorCode =
      typeof data.error === "string" ? data.error : "";

    const message =
      typeof data.message === "string" ? data.message : "";

    throw new Error(
      MESSAGES[errorCode] || message || "Something went wrong. Try again."
    );
  }

  return data as T;
}