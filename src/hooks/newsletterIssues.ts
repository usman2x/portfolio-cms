import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeValidateHook,
} from 'payload'
import { APIError } from 'payload'

import { leadsInbox, sendEmail } from '@/lib/email'
import { issueSubject, renderIssueEmail } from '@/lib/newsletterSender'
import type { NewsletterIssue, Post } from '@/payload-types'

const HOUR_MS = 60 * 60 * 1000

type SenderContext = { newsletterSender?: boolean; newsletterTestTo?: string }

// Scheduling without a time means "now"; an empty subject is filled from the template so the
// send has a readable title in the admin list.
export const setNewsletterIssueDefaults: CollectionBeforeValidateHook = async ({ data, req }) => {
  if (!data) return data
  const next = { ...data }
  if (next.status === 'scheduled' && !next.scheduledAt) {
    next.scheduledAt = new Date().toISOString()
  }
  if (!next.subject && next.post) {
    const postId = typeof next.post === 'object' ? next.post.id : next.post
    try {
      const post = await req.payload.findByID({ collection: 'posts', id: postId, depth: 0, draft: true, req })
      const settings = await req.payload.findGlobal({ slug: 'newsletter-settings', req })
      next.subject = issueSubject({ subject: null }, post, settings.issueEmail || {})
    } catch {
      // Left empty; the template is applied again when sending.
    }
  }
  return next
}

// Editors move a send between Draft, Scheduled and Cancelled; Sending, Sent and Paused are set
// by the sender. A sent issue cannot be scheduled again, so nobody gets the same email twice.
export const guardNewsletterIssue: CollectionBeforeChangeHook = async ({
  context,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const ctx = context as SenderContext
  if (ctx.newsletterSender) return data

  const previous = (originalDoc as NewsletterIssue | undefined)?.status
  const next = data.status as NewsletterIssue['status'] | undefined

  if (next && next !== previous && (next === 'sending' || next === 'sent')) {
    throw new APIError('Sending and Sent are set by the CMS. Choose Scheduled to send.', 400)
  }
  if (previous === 'sent' && next && next !== 'sent') {
    throw new APIError('This newsletter was already sent. Create a new send to email it again.', 400)
  }
  if (previous === 'sending' && next && !['sending', 'cancelled'].includes(next)) {
    throw new APIError('This newsletter is being sent. You can only cancel it now.', 400)
  }

  if (next === 'scheduled' && data.post) {
    const postId = typeof data.post === 'object' ? data.post.id : data.post
    const post = await req.payload.findByID({ collection: 'posts', id: postId, depth: 0, req })
    if (post.status !== 'published') {
      throw new APIError('Publish the article before scheduling its newsletter.', 400)
    }
  }

  if (data.sendTest) {
    const email = (req.user as { email?: string } | null)?.email
    ctx.newsletterTestTo = email || leadsInbox()
    data.sendTest = false
  }

  if (operation === 'create' && !data.status) data.status = 'draft'
  return data
}

export const sendNewsletterTestOnSave: CollectionAfterChangeHook = async ({ context, doc, req }) => {
  const to = (context as SenderContext).newsletterTestTo
  if (!to) return doc

  const issue = doc as NewsletterIssue
  const postId = issue.post && typeof issue.post === 'object' ? issue.post.id : issue.post
  if (!postId) return doc
  const post = await req.payload.findByID({ collection: 'posts', id: postId, depth: 0, draft: true, req })
  const settings = await req.payload.findGlobal({ slug: 'newsletter-settings', req })
  const template = settings.issueEmail || {}
  const { html, text } = renderIssueEmail(issue, post, template, '#test-unsubscribe')
  await sendEmail(
    req.payload,
    { to, subject: `[Test] ${issueSubject(issue, post, template)}`, html, text },
    `newsletter test ${issue.id}`,
  )
  console.info(`[newsletter] test of ${issue.id} sent`)
  return doc
}

// Posts afterChange: the first time an article is published, create its newsletter send (a draft
// for review, or scheduled when the Newsletter global sets autoScheduleHours).
export const createNewsletterIssueOnPublish: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  const post = doc as Post
  const before = previousDoc as Post | undefined
  if (post.kind !== 'article' || post.status !== 'published' || before?.status === 'published') {
    return doc
  }

  try {
    const existing = await req.payload.count({
      collection: 'newsletter-issues',
      where: { post: { equals: post.id } },
      req,
    })
    if (existing.totalDocs > 0) return doc

    const settings = await req.payload.findGlobal({ slug: 'newsletter-settings', req })
    if (!settings.enabled) return doc
    const hours = settings.issueEmail?.autoScheduleHours
    const autoSchedule = typeof hours === 'number'

    await req.payload.create({
      collection: 'newsletter-issues',
      data: {
        post: post.id,
        status: autoSchedule ? 'scheduled' : 'draft',
        scheduledAt: autoSchedule ? new Date(Date.now() + hours * HOUR_MS).toISOString() : undefined,
      },
      req,
      context: { newsletterSender: true },
    })
    console.info(`[newsletter] ${autoSchedule ? 'scheduled' : 'draft'} send created for post ${post.id}`)
  } catch (error) {
    // Publishing must never fail because of the newsletter.
    console.error(
      `[newsletter] could not create a send for post ${post.id}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  return doc
}

// A send must point at its article (newsletter_issues.post_id is NOT NULL), so deleting an article
// with sends failed with a database error. Unsent drafts and cancelled sends go with the article;
// any send that has emailed, is emailing or will email subscribers keeps the article, so the
// newsletter history stays intact. Unpublish such an article instead.
const BLOCKING_SEND: Partial<Record<NewsletterIssue['status'], string>> = {
  scheduled: 'has a scheduled newsletter send. Cancel the send first',
  sending: 'is being sent to subscribers right now. Wait for the send to finish',
  paused: 'was partly sent to subscribers. Set it to Draft (unpublish) instead',
  sent: 'was sent to subscribers. Set it to Draft (unpublish) instead',
}

export const handleNewsletterIssuesOnPostDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!id) return
  const { docs } = await req.payload.find({
    collection: 'newsletter-issues',
    where: { post: { equals: id } },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    req,
  })
  const blocking = docs.find((issue) => BLOCKING_SEND[issue.status])
  if (blocking) {
    throw new APIError(`This article ${BLOCKING_SEND[blocking.status]}.`, 400, undefined, true)
  }
  for (const issue of docs) {
    await req.payload.delete({ collection: 'newsletter-issues', id: issue.id, overrideAccess: true, req })
  }
}
