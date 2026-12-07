import config from "@payload-config";
import { getPayload } from "payload";

import { uiUrl } from "@/lib/publicForm";

// Linked from the confirmation email; always lands on a page of the static site.
export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> => {
  const { token } = await params;
  const payload = await getPayload({ config });
  const found = await payload.find({
    collection: "subscribers",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { confirmToken: { equals: token } },
  });
  const subscriber = found.docs[0];

  if (!subscriber || subscriber.status === "spam") {
    return Response.redirect(uiUrl("/newsletter/?status=invalid"), 303);
  }

  if (subscriber.status !== "confirmed") {
    await payload.update({
      collection: "subscribers",
      id: subscriber.id,
      data: { status: "confirmed", confirmedAt: new Date().toISOString(), unsubscribedAt: null },
      overrideAccess: true,
    });
    console.info(`[newsletter] subscriber ${subscriber.id} confirmed`);
  }

  return Response.redirect(uiUrl("/newsletter/?status=confirmed"), 303);
};
