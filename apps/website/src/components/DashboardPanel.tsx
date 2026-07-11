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
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition hover:bg-surface/50"
        aria-expanded={open}
      >
        <div>
          <h2 className="text-base font-semibold text-imperial">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        <span className="mt-0.5 text-xs font-medium text-muted" aria-hidden>
          {open ? '−' : '+'}
        </span>
      </button>
      {open && <div className="border-t border-border px-5 py-5">{children}</div>}
    </section>
  )
}
