import { useState, type ReactNode } from 'react'

export function DashboardPanel({
  title,
  description,
  defaultOpen = true,
  children,
}: {
  title: string
  description?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className="info-panel overflow-hidden !p-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left transition hover:bg-steel-light/80"
        aria-expanded={open}
      >
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        <span className="mt-0.5 text-xs font-medium text-muted" aria-hidden>
          {open ? '−' : '+'}
        </span>
      </button>
      {open && <div className="border-t border-steel/25 px-4 py-4">{children}</div>}
    </section>
  )
}
