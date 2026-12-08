import type { CollectionConfig } from 'payload'

import { hiddenFromEditors, isAdmin } from '@/access/isAdmin'
import {
  captureIncomingMediaBlobs,
  persistMediaBlobs,
  removeMediaBlobsOnDelete,
} from '@/hooks/media'

// Private files handed out through a per-request link (the handbook PDF). They share the
// media_blobs table with Media but are never served by the public media route: only
// /api/handbook/download/<token> reads them.
export const Downloads: CollectionConfig = {
  slug: 'downloads',
  labels: { singular: 'Private Download', plural: 'Private Downloads' },
  admin: {
    hidden: hiddenFromEditors,
    useAsTitle: 'title',
    defaultColumns: ['title', 'filename', 'filesize', 'updatedAt'],
    description: 'Files sent by private link only, such as the handbook PDF. Never public.',
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  upload: {
    disableLocalStorage: true,
    mimeTypes: ['application/pdf'],
  },
  hooks: {
    beforeOperation: [captureIncomingMediaBlobs],
    afterChange: [persistMediaBlobs],
    afterDelete: [removeMediaBlobsOnDelete],
  },
  fields: [{ name: 'title', type: 'text', required: true }],
}
