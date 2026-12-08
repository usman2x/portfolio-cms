import type { CollectionConfig } from 'payload'

import { isStaff, publicAccess, totpPublicRead } from '@/access/isAdmin'
import {
  attachUploadedBy,
  captureIncomingMediaBlobs,
  persistMediaBlobs,
  preventDeletingMediaUsedByPublishedPosts,
  removeMediaBlobsOnDelete,
} from '@/hooks/media'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
  },
  custom: totpPublicRead,
  access: {
    create: isStaff,
    delete: isStaff,
    read: publicAccess(({ req }) => {
      if (isStaff({ req })) {
        return true
      }

      return {
        isPublic: {
          equals: true,
        },
      }
    }),
    update: isStaff,
  },
  upload: {
    disableLocalStorage: true,
    imageSizes: [
      {
        name: 'thumbnail',
        width: 480,
      },
      {
        name: 'card',
        width: 1200,
      },
      {
        name: 'og',
        width: 1200,
        height: 630,
      },
    ],
    mimeTypes: ['image/*'],
  },
  hooks: {
    beforeChange: [attachUploadedBy],
    beforeDelete: [preventDeletingMediaUsedByPublishedPosts],
    beforeOperation: [captureIncomingMediaBlobs],
    afterChange: [persistMediaBlobs],
    afterDelete: [removeMediaBlobsOnDelete],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'caption',
      type: 'textarea',
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'usageType',
      type: 'select',
      required: true,
      defaultValue: 'generic',
      options: [
        {
          label: 'Cover',
          value: 'cover',
        },
        {
          label: 'Inline',
          value: 'inline',
        },
        {
          label: 'Open Graph',
          value: 'og',
        },
        {
          label: 'Generic',
          value: 'generic',
        },
      ],
    },
    {
      name: 'isPublic',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
