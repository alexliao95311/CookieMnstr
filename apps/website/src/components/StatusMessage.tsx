export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-imperial" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-rust/20 bg-rust/5 p-4 text-sm text-rust" role="alert">
      {message}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-muted">{message}</p>
}
