import { postgresAdapter } from '@payloadcms/db-postgres'
import {
  customType,
  integer,
  pgSchema,
  text,
  timestamp,
  uuid,
} from '@payloadcms/db-postgres/drizzle/pg-core'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { payloadTotp } from 'payload-totp'
import sharp from 'sharp'

import { AuthCodes } from '@/collections/AuthCodes'
import { Downloads } from '@/collections/Downloads'
import { HandbookRequests } from '@/collections/HandbookRequests'
import { Media } from '@/collections/Media'
import { NewsletterIssues } from '@/collections/NewsletterIssues'
import { Posts } from '@/collections/Posts'
import { QuoteRequests } from '@/collections/QuoteRequests'
import { Services } from '@/collections/Services'
import { Subscribers } from '@/collections/Subscribers'
import { Tags } from '@/collections/Tags'
import { Testimonials } from '@/collections/Testimonials'
import { Users } from '@/collections/Users'
import { WorkExperience } from '@/collections/WorkExperience'
import { AboutPage } from '@/globals/AboutPage'
import { HandbookPage } from '@/globals/HandbookPage'
import { HandbookSettings } from '@/globals/HandbookSettings'
import { ArchiveSettings } from '@/globals/ArchiveSettings'
import { HomePage } from '@/globals/HomePage'
import { NewsletterSettings } from '@/globals/NewsletterSettings'
import { PrivacyPage } from '@/globals/PrivacyPage'
import { ProjectTemplate } from '@/globals/ProjectTemplate'
import { QuotePage } from '@/globals/QuotePage'
import { SiteSettings } from '@/globals/SiteSettings'
import { SystemPages } from '@/globals/SystemPages'
import { TestimonialsPage } from '@/globals/TestimonialsPage'
import { emailAdapter } from '@/lib/email'
import { startNewsletterTicker } from '@/lib/newsletterSender'
import { startRetentionTimer } from '@/lib/retention'
import { migrations } from '@/migrations'
import { rebuildUIEndpoint } from '@/endpoints/rebuildUI'
import { withSentenceCaseLabels } from '@/lib/sentenceCaseLabels'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const schemaName = process.env.DB_SCHEMA || 'cms'
const serverURL = (process.env.NEXT_PUBLIC_SERVER_URL || '').trim().replace(/\/+$/, '')
const csrfOrigins = (process.env.CSRF_ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
const bytea = customType<{ data: Buffer; notNull: false; default: false }>({
  dataType() {
    return 'bytea'
  },
})

export default buildConfig({
  serverURL,
  // Payload adds serverURL to this allow-list; cookie auth from any other origin is rejected.
  csrf: csrfOrigins,
  cookiePrefix: 'portfolio',
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' · Muhammad Usman CMS',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' }],
    },
    components: {
      graphics: {
        Logo: '/components/AdminGraphics#AdminLogo',
        Icon: '/components/AdminGraphics#AdminIcon',
      },
      beforeDashboard: ['/components/RebuildUI'],
      beforeNavLinks: ['/components/ContentNav'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
      importMapFile: path.resolve(dirname, 'app/(payload)/admin/importMap.js'),
    },
  },
  collections: [
    Users,
    Tags,
    Media,
    Posts,
    WorkExperience,
    Testimonials,
    Services,
    QuoteRequests,
    HandbookRequests,
    Subscribers,
    NewsletterIssues,
    Downloads,
    AuthCodes,
  ].map(withSentenceCaseLabels),
  endpoints: [rebuildUIEndpoint],
  globals: [
    SiteSettings,
    HomePage,
    AboutPage,
    TestimonialsPage,
    QuotePage,
    ArchiveSettings,
    ProjectTemplate,
    SystemPages,
    HandbookPage,
    NewsletterSettings,
    PrivacyPage,
    HandbookSettings,
  ].map(withSentenceCaseLabels),
  email: emailAdapter(),
  onInit: async (payload) => {
    await startNewsletterTicker(payload)
    startRetentionTimer(payload)
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  sharp,
  db: postgresAdapter({
    idType: 'uuid',
    migrationDir: path.resolve(dirname, 'migrations'),
    // Schema changes go through committed migrations only; dev-mode pushes cause drift.
    push: false,
    schemaName,
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    prodMigrations: migrations,
    beforeSchemaInit: [
      ({ schema }) => {
        const customSchema = pgSchema(schemaName)
        const mediaBlobs = customSchema.table('media_blobs', {
          id: uuid('id').primaryKey().defaultRandom(),
          mediaID: uuid('media_id').notNull(),
          variant: text('variant').notNull(),
          mimeType: text('mime_type').notNull(),
          byteSize: integer('byte_size').notNull(),
          data: bytea('data').notNull(),
          createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
          updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
        })

        return {
          ...schema,
          tables: {
            ...schema.tables,
            mediaBlobs,
          },
        }
      },
    ],
  }),
  plugins: [
    // Must stay last: it wraps the access of every collection and global added before it, so
    // every signed-in session needs an authenticator code. Public reads opt out and re-check it
    // for signed-in users (see src/access/isAdmin.ts).
    payloadTotp({
      collection: 'users',
      forceSetup: true,
      totp: { issuer: 'Portfolio CMS' },
    }),
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
