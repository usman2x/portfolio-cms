import type { Payload } from "payload";

// The privacy page promises that contact messages and handbook requests are deleted after two
// years. This deletes them once a day; newsletter subscribers are kept until they unsubscribe.
const RETENTION_MS = 2 * 365 * 24 * 60 * 60 * 1000;
const RUN_EVERY_MS = 24 * 60 * 60 * 1000;
const COLLECTIONS = ["quote-requests", "handbook-requests"] as const;

export const deleteExpiredRequests = async (payload: Payload, now = Date.now()): Promise<number> => {
  const cutoff = new Date(now - RETENTION_MS).toISOString();
  let deleted = 0;
  for (const collection of COLLECTIONS) {
    try {
      const result = await payload.delete({
        collection,
        where: { createdAt: { less_than: cutoff } },
        overrideAccess: true,
      });
      deleted += result.docs.length;
      if (result.docs.length) {
        console.info(`[retention] deleted ${result.docs.length} ${collection} older than ${cutoff}`);
      }
      for (const error of result.errors) {
        console.error(`[retention] could not delete ${collection}/${error.id}: ${error.message}`);
      }
    } catch (error) {
      console.error(
        `[retention] ${collection} run failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  return deleted;
};

const globalState = globalThis as typeof globalThis & { retentionTimer?: NodeJS.Timeout };

// Called from Payload's onInit alongside the newsletter ticker, with the same guards.
export const startRetentionTimer = (payload: Payload): void => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (globalState.retentionTimer) return;

  void deleteExpiredRequests(payload);
  globalState.retentionTimer = setInterval(() => {
    void deleteExpiredRequests(payload);
  }, RUN_EVERY_MS);
  console.info("[retention] started (deletes requests older than two years, daily)");
};
