import type { ReactNode } from 'react'

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <header className="mb-10">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">{eyebrow}</p>
      )}
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-imperial sm:text-4xl">{title}</h1>
      {description && <p className="mt-3 text-base leading-relaxed text-muted">{description}</p>}
      {children && <div className="mt-6">{children}</div>}
    </header>
  )
}
