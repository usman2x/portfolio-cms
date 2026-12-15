import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'

import { databaseTable } from '@/lib/databaseSchema'

type UploadLike = {
  data?: Buffer
  mimetype?: string
  size?: number
}

type BlobRecord = {
  byteSize: number
  data: Buffer
  mimeType: string
  variant: string
}

const getExecutor = (req: PayloadRequest): { execute: (query: unknown) => Promise<unknown> } => {
  const db = req.payload.db as {
    drizzle?: { execute: (query: unknown) => Promise<unknown> }
    execute?: (query: unknown) => Promise<unknown>
  }

  if (db.drizzle?.execute) {
    return { execute: db.drizzle.execute.bind(db.drizzle) }
  }

  if (db.execute) {
    return { execute: db.execute.bind(db) }
  }

  throw new Error('Postgres executor not available on Payload db adapter.')
}

const insertBlob = async (
  req: PayloadRequest,
  mediaId: string,
  blob: BlobRecord,
): Promise<void> => {
  const db = getExecutor(req)

  await db.execute(
    sql`INSERT INTO ${databaseTable('media_blobs')} (media_id, variant, mime_type, byte_size, data) VALUES (${mediaId}, ${blob.variant}, ${blob.mimeType}, ${blob.byteSize}, ${blob.data})`,
  )
}

export const replaceMediaBlobs = async (
  req: PayloadRequest,
  mediaId: string,
  blobs: BlobRecord[],
): Promise<void> => {
  const db = getExecutor(req)
  await db.execute(sql`DELETE FROM ${databaseTable('media_blobs')} WHERE media_id = ${mediaId}`)

  for (const blob of blobs) {
    await insertBlob(req, mediaId, blob)
  }
}

export const deleteMediaBlobs = async (req: PayloadRequest, mediaId: string): Promise<void> => {
  const db = getExecutor(req)
  await db.execute(sql`DELETE FROM ${databaseTable('media_blobs')} WHERE media_id = ${mediaId}`)
}

export const buildBlobsFromRequest = (
  file: UploadLike | undefined,
  uploadSizes: Record<string, Buffer> | undefined,
): BlobRecord[] => {
  if (!file?.data || !file?.mimetype || !file?.size) {
    return []
  }

  const blobs: BlobRecord[] = [
    {
      variant: 'original',
      mimeType: file.mimetype,
      byteSize: file.size,
      data: file.data,
    },
  ]

  blobs.push(...buildSizeBlobs(uploadSizes, () => file.mimetype as string))

  return blobs
}

// A size can have its own format (WebP sizes of a PNG), so each blob takes the size's mime type.
export const buildSizeBlobs = (
  uploadSizes: Record<string, Buffer> | undefined,
  mimeTypeFor: (variant: string) => string,
): BlobRecord[] => Object.entries(uploadSizes ?? {}).map(([variant, data]) => ({
  variant,
  mimeType: mimeTypeFor(variant),
  byteSize: data.byteLength,
  data,
}))

// Original bytes of an upload, for routes that serve files outside the public media route.
export const readOriginalBlob = async (
  payload: Payload,
  uploadId: string,
): Promise<{ data: Uint8Array<ArrayBuffer>; mimeType: string } | null> => {
  const db = getExecutor({ payload } as PayloadRequest)
  const result = (await db.execute(
    sql`SELECT data, mime_type FROM ${databaseTable('media_blobs')} WHERE media_id = ${uploadId} AND variant = 'original' LIMIT 1`,
  )) as { rows?: { data?: Buffer | Uint8Array; mime_type?: string }[] }
  const row = Array.isArray(result) ? result[0] : result.rows?.[0]

  if (!row?.data || !row.mime_type) return null
  return { data: Uint8Array.from(row.data), mimeType: row.mime_type }
}
