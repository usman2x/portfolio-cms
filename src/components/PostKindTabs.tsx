'use client'

import { Link, useConfig } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

import { kindFromSearchParams, postKindCreatePath, postKindListPath, postKinds } from '@/lib/postKinds'

export default function PostKindTabs() {
  const {
    config: {
      routes: { admin: adminRoute },
    },
  } = useConfig()
  const activeKind = kindFromSearchParams(useSearchParams())
  const active = postKinds.find((item) => item.kind === activeKind)

  // The list header always shows the collection's plural label and a generic "Create New"
  // (which makes an article). On a filtered list, title it by kind and let custom.scss hide
  // that button and columns that don't apply, via data-post-kind.
  useEffect(() => {
    if (!active) return undefined
    const root = document.documentElement
    const title = document.querySelector('.list-header__title')
    const original = title?.textContent ?? null
    root.dataset.postKind = active.kind
    if (title) title.textContent = active.label
    return () => {
      delete root.dataset.postKind
      if (title && original !== null) title.textContent = original
    }
  }, [active])

  return (
    <div className="post-kind-tabs">
      <nav aria-label="Content type" className="post-kind-tabs__list">
        {postKinds.map(({ kind, label }) => (
          <Link
            aria-current={kind === activeKind ? 'page' : undefined}
            className={`post-kind-tabs__tab${kind === activeKind ? ' post-kind-tabs__tab--active' : ''}`}
            href={postKindListPath(adminRoute, kind)}
            key={kind}
            prefetch={false}
          >
            {label}
          </Link>
        ))}
      </nav>
      {active && (
        <Link className="btn btn--style-primary btn--size-small" href={postKindCreatePath(adminRoute, active.kind)} prefetch={false}>
          New {active.singular}
        </Link>
      )}
    </div>
  )
}
