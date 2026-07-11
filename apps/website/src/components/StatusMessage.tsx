export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-steel/40 border-t-imperial" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="info-panel text-sm text-rust" role="alert">
      {message}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-muted">{message}</p>
}
