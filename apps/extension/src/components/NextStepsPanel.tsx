import type { NextStep } from '../lib/nextSteps'

export function NextStepsPanel({ steps }: { steps: NextStep[] }) {
  if (steps.length === 0) return null

  return (
    <section
      className="info-panel animate-fade-up"
      style={{ animationDelay: '0.55s' }}
    >
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">What to do next</h2>
      <ol className="mt-3 space-y-0">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className="animate-slide-in relative flex gap-3 pb-4 last:pb-0"
            style={{ animationDelay: `${600 + index * 100}ms` }}
          >
            <div className="flex flex-col items-center self-stretch">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-golden/90 text-[11px] font-bold text-neutral-900">
                {index + 1}
              </span>
              {index < steps.length - 1 && (
                <span
                  className="my-1 w-px flex-1 min-h-3 bg-steel/40 animate-grow-line"
                  style={{ animationDelay: `${700 + index * 100}ms` }}
                />
              )}
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-xs font-semibold leading-snug text-neutral-900">{step.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
