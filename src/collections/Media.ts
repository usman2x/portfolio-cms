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
    description:
      'Upload PNG or JPEG, ideally 1600px wide or more. The site shows smaller WebP copies that are made automatically.',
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
    // The sizes the site shows are WebP (screenshots shrink by roughly 70% against PNG). The `og`
    // size keeps the original format, because some link-preview crawlers don't read WebP.
    // withoutEnlargement keeps a smaller image at its own width (still WebP) instead of skipping the
    // size, so the site never falls back to the original. After changing sizes, run
    // `npm run media:regenerate` to rebuild existing ones.
    imageSizes: [
      {
        name: 'thumbnail',
        width: 480,
        formatOptions: { format: 'webp', options: { quality: 80 } },
        withoutEnlargement: true,
      },
      {
        name: 'card',
        width: 1200,
        formatOptions: { format: 'webp', options: { quality: 80 } },
        withoutEnlargement: true,
      },
      {
        // Wide screens at 2x (the featured gallery image), so they never fall back to the original.
        name: 'large',
        width: 2000,
        formatOptions: { format: 'webp', options: { quality: 80 } },
        withoutEnlargement: true,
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
      admin: {
        description:
          'What the image shows, for people who can\'t see it, e.g. "Paisy wallet home screen with balance and recent activity".',
      },
    },
    {
      name: 'caption',
      type: 'textarea',
      admin: { description: 'Optional. Shown under the image in project galleries.' },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, description: 'Set automatically.' },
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
      admin: { description: 'A label for finding images here. It doesn\'t change how the image is shown.' },
    },
    {
      name: 'isPublic',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Set automatically when a published article or project uses this image. Until then it is only visible in the admin.',
      },
    },
  ],
}
