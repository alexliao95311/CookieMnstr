export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return <p className="text-sm text-neutral-500" role="status">{label}</p>
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
      {message}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-neutral-500">{message}</p>
}
