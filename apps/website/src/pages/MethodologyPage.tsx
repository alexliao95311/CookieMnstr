import { PageHeader } from '../components/PageHeader'
import { GradeBadge } from '../components/GradeBadge'
import type { Grade } from '../types/website'

const SCORE_CATEGORIES = [
  { name: 'Trackers', weight: '30 pts', detail: 'Ads, analytics, session recording' },
  { name: 'Cookies', weight: '25 pts', detail: 'Third-party, long-lived, missing flags' },
  { name: 'Consent Banner', weight: '20 pts', detail: 'Missing banner, hidden reject, preselection' },
  { name: 'Transparency', weight: '15 pts', detail: 'Privacy policy discoverability' },
  { name: 'Policy Match', weight: 'Variable', detail: 'Behavior vs. policy gaps' },
]

const GRADES: { grade: Grade; range: string; meaning: string }[] = [
  { grade: 'A', range: '90–100', meaning: 'Strong privacy practices' },
  { grade: 'B', range: '80–89', meaning: 'Good, minor issues' },
  { grade: 'C', range: '70–79', meaning: 'Moderate concerns' },
  { grade: 'D', range: '60–69', meaning: 'Significant issues' },
  { grade: 'F', range: 'Below 60', meaning: 'Major privacy gaps' },
]

export function MethodologyPage() {
  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <PageHeader
        title="How It Works"
        description="Scores start at 100. Each finding deducts points with evidence attached. Not legal advice."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="info-panel lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">Scoring</h2>
          <dl className="mt-4 flex flex-col">
            {SCORE_CATEGORIES.map((item, index) => (
              <div
                key={item.name}
                className={`flex items-baseline justify-between gap-4 py-3 ${index > 0 ? 'border-t border-steel/25' : ''}`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-steel/60" />
                  <div>
                    <dt className="text-sm font-medium text-imperial">{item.name}</dt>
                    <dd className="text-sm text-muted">{item.detail}</dd>
                  </div>
                </div>
                <dd className="shrink-0 text-sm font-semibold text-imperial">{item.weight}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="info-panel">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">Grades</h2>
          <ul className="mt-4 space-y-3">
            {GRADES.map((item) => (
              <li key={item.grade} className="flex items-center gap-3">
                <GradeBadge grade={item.grade} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-imperial">{item.range} pts</p>
                  <p className="text-sm text-muted">{item.meaning}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="info-panel lg:col-span-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">Data & Privacy</h2>
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
            <li>Scans run in your browser or via our automated scanner.</li>
            <li>Cookie values and credentials are never uploaded.</li>
            <li>Extension uploads are opt-in and off by default.</li>
            <li>Demo data is clearly labeled on this site.</li>
          </ul>
        </section>
      </div>

      <section className="info-panel mt-4">
        <p className="text-sm text-muted">
          Results vary by region, login state, and consent choices. Rankings only include sites with real scans.
        </p>
      </section>
    </div>
  )
}
