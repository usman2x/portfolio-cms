import type { Payload } from "payload";

import { leadsInbox, renderEmail } from "@/lib/email";
import { unsubscribeUrl } from "@/lib/newsletter";
import { uiUrl } from "@/lib/publicForm";
import type { NewsletterIssue, NewsletterSetting, Post } from "@/payload-types";

// Sends scheduled Newsletter Sends from inside the CMS process: a ticker checks once a minute,
// takes the oldest due send and emails confirmed subscribers one by one, recording progress
// after each so a restart or a paused send resumes where it stopped.

const TICK_MS = 60 * 1000;
// The UI is a static export rebuilt after publishing; give the article page time to go live.
const PUBLISH_GRACE_MS = 10 * 60 * 1000;
// Resend allows a few requests per second; stay well under it.
const SEND_INTERVAL_MS = 600;
const PAGE_SIZE = 50;
const MAX_CONSECUTIVE_FAILURES = 3;

type IssueEmailTemplate = NonNullable<NewsletterSetting["issueEmail"]>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const articleUrl = (post: Post): string =>
  post.publicationType === "external" && post.externalUrl
    ? post.externalUrl
    : uiUrl(`/blog/${post.slug}/`);

export const issueSubject = (
  issue: Pick<NewsletterIssue, "subject">,
  post: Pick<Post, "title">,
  template: IssueEmailTemplate,
): string =>
  issue.subject ||
  (template.subjectTemplate || "{title}").replace(/\{title\}/g, post.title);

export const renderIssueEmail = (
  issue: Pick<NewsletterIssue, "intro">,
  post: Post,
  template: IssueEmailTemplate,
  unsubscribeHref: string,
) =>
  renderEmail([
    { kind: "paragraph", text: issue.intro || template.intro || "" },
    { kind: "heading", text: post.title },
    { kind: "paragraph", text: post.excerpt },
    { kind: "button", label: template.buttonLabel || "Read the article", href: articleUrl(post) },
    {
      kind: "small",
      text: template.footerText || "",
      link: { label: "Unsubscribe", href: unsubscribeHref },
    },
  ]);

const loadTemplate = async (payload: Payload): Promise<IssueEmailTemplate> => {
  const settings = await payload.findGlobal({ slug: "newsletter-settings", overrideAccess: true });
  return settings.issueEmail || {};
};

const loadPost = async (payload: Payload, issue: NewsletterIssue): Promise<Post | null> => {
  const id = issue.post && typeof issue.post === "object" ? issue.post.id : issue.post;
  if (!id) return null;
  try {
    return await payload.findByID({ collection: "posts", id, depth: 0, overrideAccess: true });
  } catch {
    return null;
  }
};

const updateIssue = (payload: Payload, id: string, data: Partial<NewsletterIssue>) =>
  payload.update({
    collection: "newsletter-issues",
    id,
    data,
    overrideAccess: true,
    context: { newsletterSender: true },
  });

const sendIssue = async (payload: Payload, issue: NewsletterIssue, post: Post): Promise<void> => {
  const template = await loadTemplate(payload);
  const subject = issueSubject(issue, post, template);
  const confirmed = { status: { equals: "confirmed" } } as const;

  const total = await payload.count({ collection: "subscribers", where: confirmed, overrideAccess: true });
  await updateIssue(payload, issue.id, {
    status: "sending",
    recipientCount: total.totalDocs,
    startedAt: issue.startedAt || new Date().toISOString(),
    lastError: null,
  });
  console.info(`[newsletter] sending ${issue.id} "${subject}" to ${total.totalDocs} subscribers`);

  let cursor = issue.cursor || "";
  let sent = issue.sentCount || 0;
  let failed = issue.failedCount || 0;
  let consecutiveFailures = 0;

  for (;;) {
    const current = await payload.findByID({
      collection: "newsletter-issues",
      id: issue.id,
      depth: 0,
      overrideAccess: true,
    });
    if (current.status === "cancelled") {
      console.info(`[newsletter] ${issue.id} cancelled after ${sent} emails`);
      return;
    }

    const page = await payload.find({
      collection: "subscribers",
      depth: 0,
      limit: PAGE_SIZE,
      overrideAccess: true,
      sort: "createdAt",
      where: cursor
        ? { and: [confirmed, { createdAt: { greater_than: cursor } }] }
        : confirmed,
    });
    if (!page.docs.length) break;

    for (const subscriber of page.docs) {
      const unsubscribe = unsubscribeUrl(subscriber.unsubscribeToken || "");
      const { html, text } = renderIssueEmail(issue, post, template, unsubscribe);
      try {
        await payload.sendEmail({
          to: subscriber.email,
          subject,
          html,
          text,
          replyTo: leadsInbox(),
          headers: {
            "List-Unsubscribe": `<${unsubscribe}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        sent += 1;
        consecutiveFailures = 0;
      } catch (error) {
        failed += 1;
        consecutiveFailures += 1;
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[newsletter] ${issue.id}: send to subscriber ${subscriber.id} failed: ${message}`);
        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          // Stop before the failing recipient so a resume retries it.
          await updateIssue(payload, issue.id, {
            status: "paused",
            sentCount: sent,
            failedCount: failed,
            cursor,
            lastError: message.slice(0, 500),
          });
          console.warn(`[newsletter] ${issue.id} paused after ${MAX_CONSECUTIVE_FAILURES} failures in a row`);
          return;
        }
      }
      cursor = subscriber.createdAt;
      await updateIssue(payload, issue.id, { sentCount: sent, failedCount: failed, cursor });
      await sleep(SEND_INTERVAL_MS);
    }
  }

  await updateIssue(payload, issue.id, {
    status: "sent",
    sentCount: sent,
    failedCount: failed,
    finishedAt: new Date().toISOString(),
  });
  console.info(`[newsletter] ${issue.id} sent: ${sent} delivered to Resend, ${failed} failed`);
};

let running = false;

export const runDueNewsletterIssues = async (payload: Payload): Promise<void> => {
  if (running) return;
  running = true;
  try {
    const due = await payload.find({
      collection: "newsletter-issues",
      depth: 0,
      limit: 10,
      overrideAccess: true,
      sort: "scheduledAt",
      where: {
        and: [
          { status: { equals: "scheduled" } },
          { scheduledAt: { less_than_equal: new Date().toISOString() } },
        ],
      },
    });

    for (const issue of due.docs) {
      const post = await loadPost(payload, issue);
      if (!post || post.status !== "published") {
        await updateIssue(payload, issue.id, {
          status: "paused",
          lastError: "The article is not published.",
        });
        continue;
      }
      const publishedAt = post.publishedAt ? new Date(post.publishedAt).getTime() : 0;
      if (Date.now() - publishedAt < PUBLISH_GRACE_MS) continue;

      await sendIssue(payload, issue, post);
    }
  } catch (error) {
    console.error(`[newsletter] run failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    running = false;
  }
};

const globalState = globalThis as typeof globalThis & { newsletterTicker?: NodeJS.Timeout };

// Called from Payload's onInit. Only the Next.js server runs it; the Payload CLI (migrate,
// generate:types) and `next build` do not.
export const startNewsletterTicker = async (payload: Payload): Promise<void> => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (globalState.newsletterTicker) return;

  // A send interrupted by a restart resumes from its cursor.
  await payload.update({
    collection: "newsletter-issues",
    where: { status: { equals: "sending" } },
    data: { status: "scheduled" },
    overrideAccess: true,
    context: { newsletterSender: true },
  });

  globalState.newsletterTicker = setInterval(() => {
    void runDueNewsletterIssues(payload);
  }, TICK_MS);
  console.info("[newsletter] sender started (checks every minute)");
};
