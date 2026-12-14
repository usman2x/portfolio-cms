import config from "@payload-config";
import { getPayload } from "payload";

import { leadsInbox, renderEmail, sendEmail } from "@/lib/email";
import {
  checkOrigin,
  cmsUrl,
  createRateLimiter,
  isEmail,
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

    // Spam is stored for review but never emailed; sending never fails the form (see sendEmail).
    let acknowledged = false;
    let alerted = false;
    if (!trapped) {
      const replyByEmail = input.wantsReply && isEmail(input.email || "");
      if (replyByEmail) {
        const acknowledgement = renderEmail([
          { kind: "paragraph", text: `Hi ${input.name},` },
          { kind: "paragraph", text: quotePage.successTitle },
          {
            kind: "paragraph",
            text: `I have your message about "${input.helpType}". ${quotePage.responseNote}`,
          },
          {
            kind: "paragraph",
            text: "If you want to add anything, reply to this email.",
          },
          { kind: "rows", rows: [["Your message", input.context]] },
        ]);
        acknowledged = await sendEmail(
          payload,
          {
            to: input.email!,
            subject: "I have your message",
            replyTo: leadsInbox(),
            ...acknowledgement,
          },
          `contact acknowledgement ${created.id}`,
        );
      }

      const alert = renderEmail([
        { kind: "paragraph", text: "New contact request." },
        {
          kind: "rows",
          rows: [
            ["Intent", input.helpType],
            ["Name", input.name || ""],
            ["Email", input.email || ""],
            ["Phone", input.phone || ""],
            ["Company", input.company || ""],
            ["Engagement type", input.workType || ""],
            ["Timeline", input.timeline || ""],
            ["Budget", input.budget || ""],
            ["Reply requested", input.wantsReply ? "Yes" : "No"],
            ["Preferred contact", input.preferredContact || ""],
            ["Acknowledgement sent", acknowledged ? "Yes" : "No"],
            ["Message", input.context],
            ["Page", input.sourceUrl || ""],
          ],
        },
        {
          kind: "button",
          label: "Open in the CMS",
          href: cmsUrl(`/admin/collections/quote-requests/${created.id}`),
        },
      ]);
      alerted = await sendEmail(
        payload,
        {
          to: leadsInbox(),
          subject: `Contact (${input.helpType}): ${input.name || "Anonymous"}${input.company ? `, ${input.company}` : ""}`,
          ...(isEmail(input.email || "") ? { replyTo: input.email } : {}),
          ...alert,
        },
        `contact alert ${created.id}`,
      );
    }

    // Outcome only, no personal data.
    console.info(
      `[contact] stored request ${created.id} as ${trapped ? "spam (trap filled)" : "new"}; ` +
        `intent=${input.helpType}; reply=${input.wantsReply}; alert=${alerted}; ack=${acknowledged}`,
    );

    return Response.json({ ok: true }, { headers, status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to submit your request.";
    console.warn(`[contact] rejected submission: ${message}`);
    return Response.json({ message }, { headers, status: 400 });
  }
};
