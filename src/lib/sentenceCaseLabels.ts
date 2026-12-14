import type { CollectionConfig, Field, GlobalConfig } from 'payload'

// Payload labels an unlabelled field by Title Casing its name ("Published At", "Source Url").
// The admin follows the site's sentence case, so derive "Published at" / "Source URL" instead.
// Fields with their own label (including `label: false`) are left alone.

const ACRONYMS: Record<string, string> = {
  api: 'API',
  cta: 'CTA',
  id: 'ID',
  og: 'OG',
  pdf: 'PDF',
  seo: 'SEO',
  ui: 'UI',
  url: 'URL',
  urls: 'URLs',
}

export const sentenceCase = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase()
      if (ACRONYMS[lower]) return ACRONYMS[lower]
      return index === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower
    })
    .join(' ')

const labelFields = (fields: Field[]): Field[] =>
  fields.map((field) => {
    const next = { ...field } as Field & {
      blocks?: { fields: Field[] }[]
      fields?: Field[]
      label?: unknown
      name?: string
      tabs?: { fields: Field[] }[]
    }
    if (next.name && next.label === undefined && next.type !== 'ui') next.label = sentenceCase(next.name)
    if (next.fields) next.fields = labelFields(next.fields)
    if (next.tabs) next.tabs = next.tabs.map((tab) => ({ ...tab, fields: labelFields(tab.fields) }))
    if (next.blocks) next.blocks = next.blocks.map((block) => ({ ...block, fields: labelFields(block.fields) }))
    return next as Field
  })

export const withSentenceCaseLabels = <T extends CollectionConfig | GlobalConfig>(config: T): T => ({
  ...config,
  fields: labelFields(config.fields),
})
