import { randomBytes } from "node:crypto";
import type { Payload } from "payload";

import { leadsInbox, renderEmail, sendEmail } from "@/lib/email";
import { cmsUrl } from "@/lib/publicForm";

export const newToken = (): string => randomBytes(24).toString("base64url");

const RESEND_CONFIRMATION_AFTER_MS = 10 * 60 * 1000;

export const unsubscribeUrl = (token: string): string =>
  cmsUrl(`/api/newsletter/unsubscribe/${token}`);

// Double opt-in. The answer is the same whether or not the address is already known, so the
// form cannot be used to find out who is subscribed.
export const requestSubscription = async (
  payload: Payload,
  email: string,
  options: { source: string; sourceUrl?: string; trapped?: boolean },
): Promise<void> => {
  const existing = await payload.find({
    collection: "subscribers",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { email: { equals: email } },
  });
  const current = existing.docs[0];

  if (options.trapped) {
    if (!current) {
      await payload.create({
        collection: "subscribers",
        data: {
          email,
          status: "spam",
          source: options.source,
          sourceUrl: options.sourceUrl,
          confirmToken: newToken(),
          unsubscribeToken: newToken(),
        },
        overrideAccess: true,
      });
    }
    console.info(`[newsletter] trapped signup from ${options.source}`);
    return;
  }

  if (current?.status === "confirmed") {
    console.info(`[newsletter] already confirmed; nothing sent`);
    return;
  }

  const lastSent = current?.confirmationSentAt
    ? new Date(current.confirmationSentAt).getTime()
    : 0;
  if (current?.status === "pending" && Date.now() - lastSent < RESEND_CONFIRMATION_AFTER_MS) {
    console.info(`[newsletter] confirmation sent recently; not resending`);
    return;
  }

  const confirmToken = newToken();
  const data = {
    status: "pending" as const,
    source: options.source,
    sourceUrl: options.sourceUrl,
    confirmToken,
    confirmationSentAt: new Date().toISOString(),
  };

  const subscriber = current
    ? await payload.update({
        collection: "subscribers",
        id: current.id,
        data,
        overrideAccess: true,
      })
    : await payload.create({
        collection: "subscribers",
        data: { ...data, email, unsubscribeToken: newToken() },
        overrideAccess: true,
      });

  const { html, text } = renderEmail([
    { kind: "paragraph", text: "Please confirm that you want my newsletter." },
    {
      kind: "paragraph",
      text: "I write about software engineering, architecture and security. New articles arrive by email, never more than a few a month.",
    },
    {
      kind: "button",
      label: "Confirm my subscription",
      href: cmsUrl(`/api/newsletter/confirm/${confirmToken}`),
    },
    {
      kind: "small",
      text: "If you did not ask for this, ignore this email and you will not be subscribed.",
    },
  ]);

  await sendEmail(
    payload,
    {
      to: email,
      subject: "Confirm your newsletter subscription",
      html,
      text,
      replyTo: leadsInbox(),
    },
    `newsletter confirmation ${subscriber.id}`,
  );
  console.info(`[newsletter] confirmation sent to subscriber ${subscriber.id} (${options.source})`);
};
