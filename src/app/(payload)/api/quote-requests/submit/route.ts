import config from "@payload-config";
import { getPayload } from "payload";

import {
  checkOrigin,
  createRateLimiter,
  isTrapped,
  preflight,
  tooManyRequests,
  userAgent,
} from "@/lib/publicForm";
import { parseQuoteRequest } from "@/lib/quoteRequests";

const allowAttempt = createRateLimiter(5);

export const OPTIONS = async (request: Request): Promise<Response> =>
  preflight(request);

export const POST = async (request: Request): Promise<Response> => {
  const { headers, rejected } = checkOrigin(request);
  if (rejected) return rejected;
  if (!allowAttempt(request)) return tooManyRequests(headers);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const trapped = isTrapped(body);

    const payload = await getPayload({ config });
    const quotePage = await payload.findGlobal({
      slug: "quote-page",
      overrideAccess: true,
    });
    const values = (options: typeof quotePage.helpTypes) =>
      (options || []).map((option) => option.value).filter(Boolean);
    const input = parseQuoteRequest(body, {
      helpType: [
        ...new Set([
          ...values(quotePage.helpTypes),
          "Feedback",
          "Project or services",
          "Consultancy",
          "General message",
        ]),
      ],
      workType: values(quotePage.workTypes),
      timeline: values(quotePage.timelines),
      budget: values(quotePage.budgets),
      preferredContact: values(quotePage.contactMethods),
    });
    const created = await payload.create({
      collection: "quote-requests",
      data: {
        ...input,
        status: trapped ? "spam" : "new",
        userAgent: userAgent(request),
      },
      overrideAccess: true,
    });
    // Outcome only, no personal data.
    console.info(
      `[contact] stored request ${created.id} as ${trapped ? "spam (trap filled)" : "new"}; ` +
        `intent=${input.helpType}; reply=${input.wantsReply}`,
    );

    return Response.json({ ok: true }, { headers, status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to submit your request.";
    console.warn(`[contact] rejected submission: ${message}`);
    return Response.json({ message }, { headers, status: 400 });
  }
};
