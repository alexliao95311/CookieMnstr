export function InfoTip({ label, text }: { label: string; text: string }) {
  return (
    <span className="group relative ml-1 inline-flex">
      <span
        aria-label={`What does ${label} mean?`}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-current text-[10px] font-bold leading-none opacity-60 hover:border-golden hover:text-golden hover:opacity-100"
      >
        i
      </span>
      <p
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 z-20 ml-2 hidden w-48 -translate-y-1/2 rounded-md border border-steel/40 bg-steel-light p-2 text-xs leading-relaxed text-neutral-600 shadow-sm group-hover:block"
      >
        {text}
      </p>
    </span>
  )
}
