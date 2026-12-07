import config from "@payload-config";
import { getPayload } from "payload";

import { requestSubscription } from "@/lib/newsletter";
import {
  checkOrigin,
  clean,
  createRateLimiter,
  isEmail,
  isTrapped,
  preflight,
  tooManyRequests,
} from "@/lib/publicForm";

const allowAttempt = createRateLimiter(5);
const SOURCES = new Set(["home", "article", "popup", "footer"]);

export const OPTIONS = async (request: Request): Promise<Response> =>
  preflight(request);

export const POST = async (request: Request): Promise<Response> => {
  const { headers, rejected } = checkOrigin(request);
  if (rejected) return rejected;
  if (!allowAttempt(request)) return tooManyRequests(headers);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const email = clean(body.email, 254).toLowerCase();
    if (!isEmail(email)) {
      throw new Error("Please enter a valid email address.");
    }
    const source = clean(body.source, 40);

    const payload = await getPayload({ config });
    await requestSubscription(payload, email, {
      source: SOURCES.has(source) ? source : "other",
      sourceUrl: clean(body.source_url, 500),
      trapped: isTrapped(body),
    });

    return Response.json({ ok: true }, { headers, status: 202 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to subscribe right now.";
    console.warn(`[newsletter] rejected signup: ${message}`);
    return Response.json({ message }, { headers, status: 400 });
  }
};
