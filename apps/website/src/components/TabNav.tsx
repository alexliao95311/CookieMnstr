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
    <nav className="info-panel flex flex-wrap gap-1 !p-1.5" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded-md px-3 py-2 text-sm font-medium transition ${
            active === tab.id
              ? 'bg-page text-imperial shadow-sm'
              : 'text-muted hover:text-imperial'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
