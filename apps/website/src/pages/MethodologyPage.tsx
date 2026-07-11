import { PageHeader } from '../components/PageHeader'

const SCORE_CATEGORIES = [
  { name: 'Trackers', weight: '30 pts', detail: 'Ads, analytics, session recording' },
  { name: 'Cookies', weight: '25 pts', detail: 'Third-party, long-lived, missing flags' },
  { name: 'Consent Banner', weight: '20 pts', detail: 'Missing banner, hidden reject, preselection' },
  { name: 'Transparency', weight: '15 pts', detail: 'Privacy policy discoverability' },
  { name: 'Policy Match', weight: 'Variable', detail: 'Behavior vs. policy gaps' },
]

export function MethodologyPage() {
  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <PageHeader
        title="How It Works"
        description="Scores start at 100. Each finding deducts points with evidence attached. Not legal advice."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Scoring</h2>
        <dl className="mt-4 divide-y divide-border">
          {SCORE_CATEGORIES.map((item) => (
            <div key={item.name} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <dt className="text-sm font-medium text-imperial">{item.name}</dt>
                <dd className="text-sm text-muted">{item.detail}</dd>
              </div>
              <dd className="shrink-0 text-sm font-medium text-muted">{item.weight}</dd>
            </div>
          ))}
        </dl>
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Data & Privacy</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          <li>Scans run in your browser or via our automated scanner.</li>
          <li>Cookie values and credentials are never uploaded.</li>
          <li>Extension uploads are opt-in and off by default.</li>
          <li>Demo data is clearly labeled on this site.</li>
        </ul>
        </section>
      </div>

      <section className="mt-4 rounded-lg border border-border bg-surface/50 p-5">
        <p className="text-sm text-muted">
          Results vary by region, login state, and consent choices. Rankings only include sites with real scans.
        </p>
      </section>
    </div>
  )
}
