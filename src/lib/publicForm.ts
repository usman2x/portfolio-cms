// Shared guard for the public website forms (contact, handbook, newsletter): the UI is a static
// export on another origin, so each form route checks the origin, answers CORS preflight and
// applies a per-client rate limit before touching the database.

const WINDOW_MS = 15 * 60 * 1000;

export const allowedOrigins = (): Set<string> =>
  new Set(
    [
      process.env.UI_PUBLIC_URL,
      ...(process.env.QUOTE_ALLOWED_ORIGINS || "").split(","),
      process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000",
    ]
      .map((value) => value?.trim().replace(/\/$/, ""))
      .filter(Boolean) as string[],
  );

export const corsHeaders = (origin: string | null): HeadersInit =>
  origin && allowedOrigins().has(origin)
    ? {
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Origin": origin,
        Vary: "Origin",
      }
    : {};

export const preflight = (request: Request): Response => {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, { headers: corsHeaders(origin), status: 204 });
};

const clientKey = (request: Request): string =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  request.headers.get("x-real-ip") ||
  "unknown";

// One limiter per form, so a busy contact form does not lock a visitor out of the handbook.
export const createRateLimiter = (maxAttempts: number) => {
  const attempts = new Map<string, { count: number; expires: number }>();

  return (request: Request): boolean => {
    const client = clientKey(request);
    const now = Date.now();
    const previous = attempts.get(client);
    const rate =
      !previous || previous.expires <= now
        ? { count: 1, expires: now + WINDOW_MS }
        : { count: previous.count + 1, expires: previous.expires };
    attempts.set(client, rate);
    return rate.count <= maxAttempts;
  };
};

// Rejects a cross-origin POST from an unknown site; returns the CORS headers to answer with.
export const checkOrigin = (
  request: Request,
): { headers: HeadersInit; rejected?: Response } => {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  if (origin && !allowedOrigins().has(origin)) {
    return {
      headers,
      rejected: Response.json(
        { message: "Origin not allowed." },
        { headers, status: 403 },
      ),
    };
  }
  return { headers };
};

export const tooManyRequests = (headers: HeadersInit): Response =>
  Response.json(
    { message: "Too many requests. Please try again later." },
    { headers, status: 429 },
  );

// Spam trap shared by every public form. A filled trap keeps the submission (browser autofill
// has filled traps before) but marks it as spam and sends no email.
export const isTrapped = (body: Record<string, unknown>): boolean =>
  typeof body.hp_trap_7f3k === "string" && body.hp_trap_7f3k.trim() !== "";

export const clean = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export const isEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const userAgent = (request: Request): string =>
  (request.headers.get("user-agent") || "").slice(0, 500);

export const uiUrl = (path: string): string =>
  `${(process.env.UI_PUBLIC_URL || "http://localhost:3000").replace(/\/+$/, "")}${path}`;

export const cmsUrl = (path: string): string =>
  `${(process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3001").replace(/\/+$/, "")}${path}`;
