import config from "@payload-config";
import { getPayload } from "payload";

import { readOriginalBlob } from "@/lib/mediaBlobs";
import { uiUrl } from "@/lib/publicForm";

const backToHandbook = (reason: string): Response =>
  Response.redirect(uiUrl(`/handbook/?link=${reason}`), 303);

// The only way the handbook PDF leaves the CMS: a per-request link from the delivery email.
export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> => {
  const { token } = await params;
  const payload = await getPayload({ config });
  const found = await payload.find({
    collection: "handbook-requests",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { downloadToken: { equals: token } },
  });
  const handbookRequest = found.docs[0];

  if (!handbookRequest || handbookRequest.status === "spam") {
    return backToHandbook("invalid");
  }
  if (
    handbookRequest.linkExpiresAt &&
    new Date(handbookRequest.linkExpiresAt).getTime() < Date.now()
  ) {
    return backToHandbook("expired");
  }

  const settings = await payload.findGlobal({
    slug: "handbook-settings",
    depth: 1,
    overrideAccess: true,
  });
  const file = typeof settings.file === "object" ? settings.file : null;
  const blob = file ? await readOriginalBlob(payload, String(file.id)) : null;
  if (!file || !blob) {
    console.error(`[handbook] download for ${handbookRequest.id} failed: no handbook PDF configured`);
    return backToHandbook("unavailable");
  }

  const now = new Date().toISOString();
  await payload.update({
    collection: "handbook-requests",
    id: handbookRequest.id,
    data: {
      downloadCount: (handbookRequest.downloadCount || 0) + 1,
      firstDownloadedAt: handbookRequest.firstDownloadedAt || now,
      lastDownloadedAt: now,
    },
    overrideAccess: true,
  });

  const filename = (file.filename || "handbook.pdf").replace(/[^\w.-]+/g, "-");
  return new Response(blob.data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(blob.data.byteLength),
      "Content-Type": blob.mimeType,
      "X-Robots-Tag": "noindex",
    },
    status: 200,
  });
};
