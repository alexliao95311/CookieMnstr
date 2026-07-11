import type { NextStep } from '../lib/nextSteps'

export function NextStepsPanel({ steps }: { steps: NextStep[] }) {
  return (
    <section className="border-t border-neutral-200 pt-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">What to do next</h2>
      <ul className="mt-2 space-y-2">
        {steps.map((step, index) => (
          <li key={step.id} className="text-xs leading-relaxed text-neutral-600">
            <span className="font-medium text-neutral-900">
              {index + 1}. {step.title}
            </span>
            <span className="text-neutral-500"> {step.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
