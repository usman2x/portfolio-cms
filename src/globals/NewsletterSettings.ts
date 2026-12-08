import type { GlobalConfig } from 'payload'
import { publicGlobalAccess, publicGlobalCustom, publicGlobalHooks } from './shared'

// Newsletter signup copy (home page, article end, scroll popup) and the confirmation pages.
export const NewsletterSettings: GlobalConfig = {
  slug: 'newsletter-settings',
  label: 'Newsletter',
  access: publicGlobalAccess,
  custom: publicGlobalCustom,
  hooks: publicGlobalHooks,
  fields: [
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Off hides every newsletter signup on the site.' },
    },
    { name: 'title', type: 'text', defaultValue: 'Get new articles by email' },
    {
      name: 'description',
      type: 'textarea',
      defaultValue: 'Software engineering, architecture and security, a few times a month at most. Unsubscribe any time.',
    },
    { name: 'emailLabel', type: 'text', defaultValue: 'Email address' },
    { name: 'buttonLabel', type: 'text', defaultValue: 'Subscribe' },
    { name: 'submittingLabel', type: 'text', defaultValue: 'Subscribing…' },
    {
      name: 'successMessage',
      type: 'text',
      defaultValue: 'Almost done: check your inbox and confirm your subscription.',
    },
    { name: 'errorMessage', type: 'text', defaultValue: 'That did not work. Please try again.' },
    {
      name: 'popup',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: true, admin: { description: 'Shown on articles only.' } },
        {
          name: 'scrollDepth',
          type: 'number',
          defaultValue: 50,
          min: 10,
          max: 95,
          admin: { description: 'Percentage of the article read before it appears.' },
        },
        {
          name: 'dismissDays',
          type: 'number',
          defaultValue: 30,
          min: 1,
          admin: { description: 'Days before it shows again after being closed.' },
        },
        { name: 'title', type: 'text', defaultValue: 'Enjoying this article?' },
        { name: 'description', type: 'text', defaultValue: 'Get the next one by email.' },
      ],
    },
    {
      name: 'issueEmail',
      type: 'group',
      label: 'Article email template',
      admin: {
        description: 'Used for Newsletter Sends. {title} is replaced with the article title.',
      },
      fields: [
        { name: 'subjectTemplate', type: 'text', defaultValue: 'New article: {title}' },
        { name: 'intro', type: 'textarea', defaultValue: 'I just published a new article.' },
        { name: 'buttonLabel', type: 'text', defaultValue: 'Read the article' },
        {
          name: 'footerText',
          type: 'textarea',
          defaultValue: 'You are getting this because you subscribed at themuhammadusman.com.',
        },
        {
          name: 'autoScheduleHours',
          type: 'number',
          min: 0,
          max: 168,
          admin: {
            description:
              'Empty: publishing an article only creates a draft send for you to review. A number: the send is scheduled that many hours after publishing.',
          },
        },
      ],
    },
    {
      name: 'statusPage',
      type: 'group',
      label: 'Confirmation pages',
      fields: [
        { name: 'confirmedTitle', type: 'text', defaultValue: 'You are subscribed' },
        { name: 'confirmedMessage', type: 'textarea', defaultValue: 'Thanks for confirming. New articles will arrive in your inbox.' },
        { name: 'unsubscribedTitle', type: 'text', defaultValue: 'You are unsubscribed' },
        { name: 'unsubscribedMessage', type: 'textarea', defaultValue: 'You will not receive any more newsletter emails.' },
        { name: 'invalidTitle', type: 'text', defaultValue: 'That link did not work' },
        { name: 'invalidMessage', type: 'textarea', defaultValue: 'The link is not valid or has already been used. You can subscribe again below.' },
      ],
    },
  ],
}
