import config from "@payload-config";
import { getPayload } from "payload";

import { leadsInbox, renderEmail, sendEmail } from "@/lib/email";
import { newToken, requestSubscription } from "@/lib/newsletter";
import {
  checkOrigin,
  clean,
  cmsUrl,
  createRateLimiter,
  isEmail,
  isTrapped,
  preflight,
  tooManyRequests,
  uiUrl,
  userAgent,
} from "@/lib/publicForm";

// Each request sends an email to the address given, so the limit is tighter than the contact form.
const allowAttempt = createRateLimiter(3);
const DAY_MS = 24 * 60 * 60 * 1000;

const yes = (value: unknown): boolean => value === true || value === "true";

const parse = (body: Record<string, unknown>) => {
  const input = {
    email: clean(body.email, 254).toLowerCase(),
    name: clean(body.name, 120),
    company: clean(body.company, 160),
    role: clean(body.role, 120),
    workingOn: clean(body.working_on, 3000),
    wantsSnapshot: yes(body.wants_snapshot),
    wantsNewsletter: yes(body.wants_newsletter),
    sourceUrl: clean(body.source_url, 500),
  };
  if (!isEmail(input.email)) throw new Error("Please enter a valid work email.");
  if (!input.name) throw new Error("Please enter your name.");
  return input;
};

export const OPTIONS = async (request: Request): Promise<Response> =>
  preflight(request);

export const POST = async (request: Request): Promise<Response> => {
  const { headers, rejected } = checkOrigin(request);
  if (rejected) return rejected;
  if (!allowAttempt(request)) return tooManyRequests(headers);

  let input: ReturnType<typeof parse>;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
    input = parse(body);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to submit your request.";
    console.warn(`[handbook] rejected request: ${message}`);
    return Response.json({ message }, { headers, status: 400 });
  }

  const trapped = isTrapped(body);
  const payload = await getPayload({ config });
  const settings = await payload.findGlobal({
    slug: "handbook-settings",
    overrideAccess: true,
  });
  const token = newToken();
  const linkValidDays = settings.linkValidDays || 30;

  const created = await payload.create({
    collection: "handbook-requests",
    data: {
      ...input,
      status: trapped ? "spam" : "new",
      downloadToken: token,
      linkExpiresAt: new Date(Date.now() + linkValidDays * DAY_MS).toISOString(),
      userAgent: userAgent(request),
    },
    overrideAccess: true,
  });

  if (trapped) {
    console.info(`[handbook] stored request ${created.id} as spam (trap filled); no email sent`);
    return Response.json({ ok: true }, { headers, status: 201 });
  }

  const delivery = renderEmail([
    { kind: "paragraph", text: `Hi ${input.name},` },
    { kind: "paragraph", text: settings.emailIntro },
    { kind: "button", label: "Download the handbook (PDF)", href: cmsUrl(`/api/handbook/download/${token}`) },
    {
      kind: "paragraph",
      text: input.wantsSnapshot
        ? "You asked for a free readiness snapshot of your endpoints. I will reply to this email to arrange it."
        : "If you want help applying it, reply to this email or book a call; I offer a free readiness snapshot of your endpoints.",
    },
    ...(settings.bookCallUrl
      ? [{ kind: "button" as const, label: "Book a call", href: settings.bookCallUrl }]
      : []),
    {
      kind: "small",
      text: `The download link works for ${linkValidDays} days. After that, request the handbook again at ${uiUrl("/handbook/")}.`,
    },
  ]);
  const emailSent = await sendEmail(
    payload,
    {
      to: input.email,
      subject: settings.emailSubject,
      replyTo: leadsInbox(),
      ...delivery,
    },
    `handbook delivery ${created.id}`,
  );
  if (emailSent) {
    await payload.update({
      collection: "handbook-requests",
      id: created.id,
      data: { emailSent: true },
      overrideAccess: true,
    });
  }

  const alert = renderEmail([
    { kind: "paragraph", text: "New handbook request." },
    {
      kind: "rows",
      rows: [
        ["Name", input.name],
        ["Work email", input.email],
        ["Company", input.company],
        ["Role", input.role],
        ["Working on", input.workingOn],
        ["Wants readiness snapshot", input.wantsSnapshot ? "Yes" : "No"],
        ["Newsletter", input.wantsNewsletter ? "Yes (confirmation sent)" : "No"],
        ["Handbook email sent", emailSent ? "Yes" : "No, check the CMS log"],
        ["Page", input.sourceUrl],
      ],
    },
    { kind: "button", label: "Open in the CMS", href: cmsUrl(`/admin/collections/handbook-requests/${created.id}`) },
  ]);
  await sendEmail(
    payload,
    {
      to: leadsInbox(),
      subject: `${input.wantsSnapshot ? "[Snapshot] " : ""}Handbook request: ${input.name}${input.company ? `, ${input.company}` : ""}`,
      replyTo: input.email,
      ...alert,
    },
    `handbook alert ${created.id}`,
  );

  if (input.wantsNewsletter) {
    await requestSubscription(payload, input.email, {
      source: "handbook",
      sourceUrl: input.sourceUrl,
    });
  }

  console.info(
    `[handbook] stored request ${created.id}; emailSent=${emailSent}; snapshot=${input.wantsSnapshot}; newsletter=${input.wantsNewsletter}`,
  );
  return Response.json({ ok: true }, { headers, status: 201 });
};
