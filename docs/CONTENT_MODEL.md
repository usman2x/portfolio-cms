# Content Model

Payload 3 on Next.js 16 with PostgreSQL (`@payloadcms/db-postgres`, schema `cms`). This repository
owns the schema, access rules, admin, media storage and the public REST API that the statically
exported portfolio UI (`../portfolio-ui`) reads at build time. How the UI renders each field:
`../portfolio-ui/docs/content/CONTENT_CONFIGURATION.md`.

Source of truth: `src/collections/`, `src/globals/`, `src/hooks/`, `src/access/isAdmin.ts`,
`src/payload.config.ts`. Generated types: `src/payload-types.ts`.

## Access model

- Two roles. **Admins** (`role = admin`) write everything and manage users. **Editors**
  (`role = editor`) write website content only: Posts, Tags, Media, Work Experience, Testimonials,
  Services and every global except `handbook-settings`. Leads, subscribers, newsletter sends,
  private downloads, `handbook-settings` and other users are admin-only and hidden from editors'
  navigation. Deactivated users (`isActive = false`) cannot sign in.
- Signing in always takes the password and a code from an authenticator app (`payload-totp`
  3.0.7, pinned, `forceSetup`). Everyone sets one up at their first sign-in; until a session has
  passed the code check it can read or change nothing, public reads included. There is no email
  sign-in fallback. Custom endpoints check the same through `isVerifiedAdmin`/`isVerifiedStaff`.
  `patches/payload-totp+3.0.7.patch` (applied by `patch-package` on every install) keeps the
  setup and code forms disabled with "Signing you in…" after a correct code, instead of
  re-enabling them while the admin loads. Re-check or drop the patch when upgrading the plugin.
- Accounts are invite-only (`POST /api/users/invite`); Payload's create-first-user page works
  only on an empty database and makes that account an admin.
- Public reads are narrow. Public collections and globals opt out of the plugin's access wrapper
  (`totpPublicRead`) and wrap their read in `publicAccess`, so anonymous requests get the rule
  below and signed-in requests still need the code check:

| Content | Public read |
| --- | --- |
| Posts | `status = published` (drafts and versions are admin-only) |
| Services, Testimonials, Work Experience | `status = published` |
| Tags | all |
| Media | `isPublic = true` |
| Globals | all except `handbook-settings` |
| Users, Contact Requests, Handbook Requests, Subscribers, Newsletter Sends, Private Downloads | none |

## Collections

### Posts (`posts`) — "Articles" and "Projects" in the admin

Articles and project case studies share one collection. `kind` (`article`/`project`) splits them:
the admin nav shows separate **Articles** and **Projects** links (`components/ContentNav`, which
hides the collection's own link), the list has matching tabs and "New article/project" buttons
(`components/PostKindTabs`), and `?kind=` on the create URL preselects the kind. `kind` replaced
the `case-study` tag (migration `20261007_063707_post_kind` backfilled it); the UI still falls back
to the tag when `kind` is missing. Versions with drafts; `status` (draft/published).

- Sidebar: `kind`, `status`, `publishedAt` (set on first publish), `slug` (auto from title, locked
  after publish), `author` (defaults to the signed-in user), `tags`.
- Content tab: `title`, `excerpt`, `publicationType` (articles only: `native` or `external`),
  `externalUrl`, `externalPlatform` (medium, linkedin, other; detected from the URL when empty),
  then the card fields before the body: projects only `projectRole` and `projectOutcome` (one
  measurable result for the homepage card), `coverImage`, projects only `projectGallery` (ordered
  media), and last the rich-text `content` (not for external articles). Projects are always
  `native`. `coverImage`, `projectGallery` and `ogImage` are upload fields (thumbnails,
  drag-to-reorder); they store media IDs as before.
- SEO tab (all optional; the UI falls back to title, excerpt and cover image): `seoTitle`,
  `seoDescription`, `ogImage`, `canonicalUrl`, `noindex`.
- Hidden, kept for stored values: `externalCtaLabel` (the UI labels links from the platform),
  `readingTimeMinutes` (the UI estimates it), `featured` (unused; homepage projects come from the
  Home Page global, whose picker only offers projects).
- Publishing requires title, slug, excerpt, publish date, and either content or (external) URL and
  platform; a project also needs `projectRole` and `projectOutcome` (a cover stays optional, so a
  project without images shows the placeholder tile). Failures are returned as field validation
  errors, so the admin points at the field.
- Hooks: defaults, slug and platform detection on validate; publish requirements on change; media
  used by a published post is marked public; publishing triggers the UI rebuild webhook. Deleting a
  post removes its draft and cancelled newsletter sends and is refused while a send is scheduled,
  sending, paused or sent (unpublish instead).

### Services (`services`)

Homepage "Ways to work together". `title`, `summary`, `highlights[]`, `contactIntent` (must match
a Contact Page `helpTypes` value; default "Project or services"), `ctaLabel`, `showOnHome`,
`sortOrder`, `status`. Changes trigger the UI rebuild.

### Testimonials (`testimonials`)

`name`, `role`, `company`, `relationship` (manager = "Managed Muhammad", colleague, client, other),
`quote`, `recommendationDate`, `sourceLabel`, `sourceUrl`, `featured` (homepage), `sortOrder`,
`status`. Changes trigger the UI rebuild.

### Work Experience (`work-experience`)

`company`, `role`, `period` (free text; "Present" marks the current role), `location`, `website`,
`summary`, `highlights[]` (the UI shows the first two), `sortOrder`, `status`. Changes trigger the
UI rebuild.

### Tags (`tags`)

`name`, `slug` (auto), `description`. A tag in use by a post cannot be deleted. The list view has an
"Add several tags" box backed by `POST /api/tags/bulk` (`{ names }`, comma or newline separated,
admin only; existing slugs are skipped).

### Media (`media`)

Upload collection with WebP `thumbnail` (480w), `card` (1200w) and `large` (2000w) sizes, which
keep a smaller image at its own width instead of being skipped, and an `og` (1200×630) size in the
original format; `alt`, `caption`, `uploadedBy` (automatic), `usageType` (a label only),
`isPublic` (set when a published post uses the image). Originals and generated sizes are stored as
binaries in the `cms.media_blobs` table, each with its own mime type, and served from
`/api/media/file/<filename>`. Media used by a published post cannot be deleted. After changing the
sizes, `npm run media:regenerate -- confirm` rebuilds every image's sizes from its stored original
(without `confirm` it is a dry run); rebuild the UI afterwards so it links the new files.

### Contact Requests (`quote-requests`)

Private contact-wizard submissions: `name`, `email`, `phone`, `company`, `helpType`, `workType`,
`timeline`, `budget`, `context`, `wantsReply`, `preferredContact`, `status`, `sourceUrl`,
`userAgent`. Created only through the submit endpoint; admin-only to read.

### Handbook Requests (`handbook-requests`)

Private leads from the `/handbook/` form: `email`, `name`, `company`, `role`, `workingOn`,
`wantsSnapshot`, `wantsNewsletter`, `status` (`new`, `contacted`, `closed`, `spam`), and delivery
fields `emailSent`, `downloadToken` (hidden), `linkExpiresAt`, `downloadCount`,
`firstDownloadedAt`, `lastDownloadedAt`, plus `sourceUrl` and `userAgent`. Created only through the
submit endpoint; admin-only to read.

Contact and handbook requests older than two years are deleted once a day (`src/lib/retention.ts`,
started from `onInit` with the newsletter sender), as the privacy page promises.

### Newsletter Subscribers (`subscribers`)

Double opt-in list: `email` (unique), `status` (`pending`, `confirmed`, `unsubscribed`, `spam`),
`source` (`home`, `article`, `popup`, `footer`, `handbook`, `other`), `confirmationSentAt`,
`confirmedAt`, `unsubscribedAt`, `sourceUrl`, and hidden `confirmToken` / `unsubscribeToken`. Only
`confirmed` subscribers may be emailed. Admin-only to read.

### Newsletter Sends (`newsletter-issues`)

One newsletter email about one article: `post` (articles only), `subject` (filled from the
Newsletter global's `issueEmail.subjectTemplate` when empty), `intro`, `status` (`draft`,
`scheduled`, `sending`, `sent`, `paused`, `cancelled`), `scheduledAt` (empty when scheduling means
now), `sendTest` (save with it ticked to email a test to the signed-in admin; it resets), and
read-only progress: `recipientCount`, `sentCount`, `failedCount`, `startedAt`, `finishedAt`,
`lastError`, hidden `cursor`. Admin-only.

- Publishing an article for the first time creates its send: a draft, or scheduled
  `issueEmail.autoScheduleHours` after publishing when that is set.
- Editors choose Draft, Scheduled, Paused or Cancelled; Sending and Sent are set by the sender, a
  sent issue cannot be scheduled again, and an issue being sent can only be cancelled. Scheduling
  requires a published article.
- The sender (`src/lib/newsletterSender.ts`) runs in the CMS process, started from Payload
  `onInit` (warmed up by `src/instrumentation.ts`), and checks every minute. It sends the oldest
  due issue to `confirmed` subscribers in `createdAt` order, about two emails a second, each with
  its own unsubscribe link and `List-Unsubscribe` / one-click headers, and records the cursor after
  each email. It waits until 10 minutes after the article's `publishedAt` so the static page is
  live. Three failures in a row pause the issue with `lastError`; setting it to Scheduled again
  resumes after the cursor. An issue left `sending` by a restart resumes automatically.

### Private Downloads (`downloads`)

PDF-only upload collection (`title`), admin-only to read. Binaries share `cms.media_blobs` with
Media but are never served by the public media route; the handbook download endpoint is the only
reader.

### Users (`users`)

Auth collection: `name`, `role` (`admin`/`editor`), `isActive`, `status` (`invited` until the user
sets a password, then `active`; read-only), plus the plugin's hidden `totpSecret` (never readable).
Staff can read users (post authors); admins edit anyone, others only their own name and password.
Admins change other users' `role` and `isActive`, never their own, and cannot delete themselves.
The last admin and authors referenced by posts cannot be deleted. **Invite a user** above the list
and **Reset authenticator** (lost phone) on another user's page are admin-only. The auth cookie is
`portfolio-token`; a session that passed the code check also carries `portfolio-totp`.

### Auth codes (`auth-codes`)

Internal, no REST or admin access. One-time 6-digit email codes for setting a password, purpose
`invite` or `reset`. Only an HMAC is stored; codes expire after 10 minutes, allow 5 attempts, only
the newest works, and each account gets at most 2 a day (invites and resets together). Payload's
emailed reset link is disabled: `/admin/forgot` redirects to `/account/set-password`, and the
`forgot-password`/`reset-password` operations answer 403.

## Globals

All globals except `handbook-settings` are publicly readable, writable by admins and editors, and
trigger the UI rebuild on save. `handbook-settings` is admin-only and does not trigger a rebuild.

| Global | Purpose |
| --- | --- |
| `site-settings` | Identity, logo, portrait, contact details, meeting and resume links, social links, navigation, footer copy, book-call block, default SEO |
| `home-page` | Hero, CTA note, proof, selected work, services heading, testimonial and articles sections |
| `about-page` | Intro, summary, video, strengths, experience title, `featuredTestimonial` (relationship to testimonials, set to null if that testimonial is deleted) |
| `testimonials-page` | Testimonials page SEO and intro |
| `quote-page` | Contact page copy, `helpTypes`, `workTypes`, `timelines`, `budgets`, `contactMethods`, form labels and messages |
| `archive-settings` | Articles and projects archive titles, descriptions, SEO, filter copy, `postsPerPage`, labels |
| `project-template` | Shared case-study labels |
| `system-pages` | 404 and thank-you copy |
| `handbook-page` | `/handbook/` copy: SEO, intro, `cover`, audience and contents lists, author line, `form`, `success` and `linkNotices` copy |
| `privacy-page` | `/privacy/`: SEO, title, intro, `lastUpdated`, `sections` (heading, body) |
| `newsletter-settings` | `enabled`, signup copy, `popup`, `statusPage`, and `issueEmail` (article email template: `subjectTemplate` with `{title}`, `intro`, `buttonLabel`, `footerText`, `autoScheduleHours`) |
| `handbook-settings` | Admin-only: current handbook PDF (`file`, from Private Downloads), `linkValidDays`, delivery `emailSubject` and `emailIntro`, optional `bookCallUrl` |

## Endpoints

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `GET /api/<collection>`, `GET /api/globals/<slug>` | per access model | Payload REST |
| `GET /api/media/file/<filename>` | public media only | Binary media from `media_blobs` |
| `POST /api/quote-requests/submit` | public, origin-restricted | Contact wizard; validates intent-specific fields and rate limit; a filled honeypot (`hp_trap_7f3k`) stores the request as `spam` instead of `new`; logs each outcome as `[contact] …` (no personal data) |
| `POST /api/handbook-requests/submit` | public, origin-restricted | Handbook form; 3 per 15 minutes per client; stores the request, emails the requester a download link and `LEADS_NOTIFY_EMAIL` the answers, starts newsletter opt-in when ticked; honeypot stores `spam` and sends nothing; logs `[handbook] …` |
| `GET /api/handbook/download/<token>` | link holder | Streams the configured handbook PDF and counts the download; an unknown, spam or expired token, or no PDF configured, redirects to `<UI>/handbook/?link=invalid\|expired\|unavailable` |
| `POST /api/newsletter/subscribe` | public, origin-restricted | `{ email, source }`; sends a confirmation email (at most once per 10 minutes); same answer whether or not the address is known; logs `[newsletter] …` |
| `GET /api/newsletter/confirm/<token>` | link holder | Confirms and redirects to `<UI>/newsletter/?status=confirmed\|invalid` |
| `GET`/`POST /api/newsletter/unsubscribe/<token>` | link holder | Unsubscribes; `GET` redirects to `<UI>/newsletter/?status=unsubscribed`, `POST` is one-click (RFC 8058) |
| `POST /api/rebuild-ui` | verified staff | Manual UI rebuild (dashboard **Rebuild UI** button) |
| `POST /api/tags/bulk` | verified staff | Creates missing tags from a comma or newline list |
| `POST /api/users/invite` | verified admin | `{ email, name?, role? }`; creates an `invited` user with an unknown password and emails an invite code |
| `POST /api/users/code` | public | `{ email }`; emails a password code in the background; same answer whether or not the account exists |
| `POST /api/users/code/confirm` | code holder | `{ email, code, password }` (12 to 128 characters); sets the password and marks the user `active`; the authenticator stays as it was |
| `POST /api/users/<id>/reset-totp` | verified admin | Clears another user's authenticator; they enroll again at the next sign-in |
| `POST /api/setup-totp`, `/api/verify-totp` | signed-in user | payload-totp enrollment and code check; wrong codes count toward the 5-try lock |
| `GET /account/set-password` | public page | Request a code and set a password (invites and forgotten passwords) |

## Email

`src/lib/email.ts` configures Resend when `RESEND_API_KEY` is set (`EMAIL_FROM_ADDRESS`,
`EMAIL_FROM_NAME`; lead alerts go to `LEADS_NOTIFY_EMAIL`). Without a key, development writes each
email, links included, to the log; production refuses to send and the request records
`emailSent = false`. A failed send never fails a form: the record is stored first.

## UI rebuild webhook

After a published change (posts, services, testimonials, work experience, globals) the CMS posts to
`UI_DEPLOY_WEBHOOK_URL` with `UI_DEPLOY_WEBHOOK_TOKEN` as a bearer token. In production that is the
loopback rebuild listener on the VM (`http://127.0.0.1:9010/deploy`). Unset, no rebuild is
requested.

## Migrations and seed

- Every schema change ships with a generated migration under `src/migrations/` (see
  `docs/LOCAL_DEVELOPMENT.md`, "Schema workflow"). Development schema push is disabled.
- `scripts/seed-data.mjs` is the content baseline; `npm run seed:core` upserts it by slug, name,
  company or title and overwrites every field it defines, and never deletes. Renamed records can be
  matched by `previousCompanyNames`; the About featured testimonial is set by name
  (`featuredTestimonialName`). Remote seeding is refused unless `ALLOW_REMOTE_SEED=true`.
- Articles (`kind = article`) are not seed baseline. Local development articles
  live in `scripts/seed-articles.local.mjs` and load only through `npm run seed:dev`, which is
  local-only with no override; production articles are written in Payload Admin.

Deferred cleanup (unused fields, legacy names, seed pruning): `../portfolio-ui/docs/TODO.md`.
