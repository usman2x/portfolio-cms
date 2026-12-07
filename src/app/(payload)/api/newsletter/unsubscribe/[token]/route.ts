import config from "@payload-config";
import { getPayload } from "payload";

import { uiUrl } from "@/lib/publicForm";

const unsubscribe = async (token: string): Promise<boolean> => {
  const payload = await getPayload({ config });
  const found = await payload.find({
    collection: "subscribers",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { unsubscribeToken: { equals: token } },
  });
  const subscriber = found.docs[0];
  if (!subscriber) return false;

  if (subscriber.status !== "unsubscribed") {
    await payload.update({
      collection: "subscribers",
      id: subscriber.id,
      data: { status: "unsubscribed", unsubscribedAt: new Date().toISOString() },
      overrideAccess: true,
    });
    console.info(`[newsletter] subscriber ${subscriber.id} unsubscribed`);
  }
  return true;
};

// Link in every newsletter email.
export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> => {
  const { token } = await params;
  const ok = await unsubscribe(token);
  return Response.redirect(
    uiUrl(`/newsletter/?status=${ok ? "unsubscribed" : "invalid"}`),
    303,
  );
};

// One-click unsubscribe from the mail client (RFC 8058 List-Unsubscribe-Post).
export const POST = async (
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> => {
  const { token } = await params;
  const ok = await unsubscribe(token);
  return new Response(null, { status: ok ? 200 : 404 });
};
