export function InfoTip({ label, text }: { label: string; text: string }) {
  return (
    <span className="group relative ml-0.5 inline-flex">
      <span
        aria-label={`What does ${label} mean?`}
        className="inline-flex h-2.5 w-2.5 cursor-help items-center justify-center rounded-full border border-current text-[7px] font-bold leading-none opacity-60 hover:border-golden hover:text-golden hover:opacity-100"
      >
        i
      </span>
      <p
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 z-20 ml-1.5 hidden w-36 max-w-[calc(100vw-2.5rem)] -translate-y-1/2 rounded-md border border-neutral-200/70 bg-white/70 p-2 text-xs leading-snug text-neutral-600 shadow-sm backdrop-blur-sm group-hover:block"
      >
        {text}
      </p>
    </span>
  )
}
