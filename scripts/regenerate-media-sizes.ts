import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { databaseTable } from '@/lib/databaseSchema'
import { readOriginalBlob } from '@/lib/mediaBlobs'

// Rebuilds every image's sizes from its stored original, after the sizes in collections/Media.ts
// change (for example to WebP). Originals are kept byte for byte and keep their filenames; sizes
// get new files. Rebuild the site afterwards so it links the new size files.
//   npm run media:regenerate             dry run: lists what would change
//   npm run media:regenerate -- confirm  regenerates
// (`payload run` passes positional arguments only, so it's `confirm`, not `--confirm`.)
const confirmed = process.argv.includes('confirm')
const RESIZABLE = /^image\/(png|jpe?g|webp|avif|tiff)$/

const payload = await getPayload({ config })
const execute = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<unknown> } }).drizzle.execute.bind(
  (payload.db as unknown as { drizzle: unknown }).drizzle,
)
const variantBytes = async (): Promise<Record<string, number>> => {
  const result = (await execute(
    sql`SELECT variant, SUM(byte_size)::bigint AS bytes FROM ${databaseTable('media_blobs')} GROUP BY variant`,
  )) as { rows?: { variant: string; bytes: string }[] }
  return Object.fromEntries((result.rows ?? []).map((row) => [row.variant, Number(row.bytes)]))
}
const kib = (bytes: Record<string, number>) =>
  Object.entries(bytes).map(([variant, value]) => `${variant} ${Math.round(value / 1024)} KiB`).join(', ')

const { docs } = await payload.find({ collection: 'media', depth: 0, limit: 0, pagination: false, overrideAccess: true })
const images = docs.filter((doc) => RESIZABLE.test(doc.mimeType || ''))
console.log(`${docs.length} media, ${images.length} resizable images. Stored now: ${kib(await variantBytes())}`)

if (!confirmed) {
  for (const doc of images) console.log(`  would regenerate ${doc.filename} (${doc.mimeType})`)
  console.log('Dry run. Add `-- confirm` to regenerate.')
  process.exit(0)
}

let done = 0
for (const doc of images) {
  const original = await readOriginalBlob(payload, String(doc.id))
  if (!original) {
    console.warn(`  skipped ${doc.filename}: no stored original`)
    continue
  }
  await payload.update({
    collection: 'media',
    id: doc.id,
    data: {},
    file: {
      data: Buffer.from(original.data),
      mimetype: original.mimeType,
      name: doc.filename as string,
      size: original.data.byteLength,
    },
    overwriteExistingFiles: true,
    overrideAccess: true,
  })
  done += 1
  console.log(`  ${done}/${images.length} ${doc.filename}`)
}
console.log(`Regenerated ${done} images. Stored now: ${kib(await variantBytes())}`)
process.exit(0)
