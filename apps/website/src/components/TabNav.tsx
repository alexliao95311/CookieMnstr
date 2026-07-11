export function TabNav<T extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: { id: T; label: string }[]
  active: T
  onChange: (id: T) => void
  label: string
}) {
  return (
    <nav className="flex gap-6 overflow-x-auto border-b border-border" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition ${
            active === tab.id
              ? 'border-imperial text-imperial'
              : 'border-transparent text-muted hover:text-imperial'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
