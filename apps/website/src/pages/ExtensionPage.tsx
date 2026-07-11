import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { ExtensionPreview } from '../components/ExtensionPreview'

const FEATURES = [
  'Cookie inventory by category',
  'Tracker detection',
  'Consent banner checks',
  'Policy link discovery',
  'Transparent A–F scoring',
]

export function ExtensionPage() {
  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <PageHeader
        title="Chrome Extension"
        description="Scan any site from your browser. Uploads are optional."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-6">
          <a
            href="https://chrome.google.com/webstore"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-imperial px-5 py-2.5 text-sm font-medium text-white transition hover:bg-imperial-light"
          >
            <ChromeIcon />
            Get Chrome Extension
          </a>

          <ul className="mt-6 space-y-2">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2 text-sm text-muted">
                <span className="h-1 w-1 shrink-0 rounded-full bg-golden" aria-hidden />
                {feature}
              </li>
            ))}
          </ul>

          <details className="mt-8 group">
            <summary className="cursor-pointer text-sm font-medium text-imperial hover:underline">
              Local dev install
            </summary>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>
                <code className="text-xs text-imperial">cd apps/extension && npm install && npm run build</code>
              </li>
              <li>Open <code className="text-xs text-imperial">chrome://extensions</code>, enable Developer Mode</li>
              <li>Load unpacked from <code className="text-xs text-imperial">apps/extension/dist</code></li>
            </ol>
          </details>

          <p className="mt-6 text-sm text-muted">
            To contribute scans, enable <strong className="text-ink">Contribute Anonymous Scans</strong> in the popup.{' '}
            <Link to="/rankings" className="text-imperial hover:underline">See rankings →</Link>
          </p>
        </section>

        <ExtensionPreview />
      </div>
    </div>
  )
}

function ChromeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="currentColor" />
    </svg>
  )
}
