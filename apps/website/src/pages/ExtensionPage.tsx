import { Link } from 'react-router-dom'

export function ExtensionPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-neutral-700 sm:px-6">
      <h1 className="text-3xl font-semibold text-neutral-900">Chrome extension</h1>
      <p className="mt-4">
        The CookieMnstr extension inspects the current website for cookies, tracking technologies,
        privacy-policy links, and possible consent-banner issues — entirely in your browser.
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Features</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Cookie inventory with category labels (no cookie values stored or uploaded)</li>
          <li>Tracker detection against a curated hostname signature list</li>
          <li>Consent-banner heuristics (reject visibility, preselection, prominence)</li>
          <li>Privacy-policy link discovery with confidence scoring</li>
          <li>Deterministic A–F privacy score with transparent deductions</li>
          <li>Optional anonymous scan contribution to populate this public website</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Install a local development build</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5">
          <li>
            Build the extension bundle:
            <pre className="mt-2 overflow-x-auto rounded-md bg-neutral-100 p-3 text-xs">{`cd apps/extension
npm install
npm run build`}</pre>
          </li>
          <li>Open <code className="rounded bg-neutral-100 px-1">chrome://extensions</code></li>
          <li>Enable <strong>Developer mode</strong></li>
          <li>Click <strong>Load unpacked</strong> and select <code className="rounded bg-neutral-100 px-1">apps/extension/dist</code></li>
          <li>Set <code className="rounded bg-neutral-100 px-1">VITE_API_BASE_URL=http://localhost:5433</code> in <code className="rounded bg-neutral-100 px-1">apps/extension/.env</code> before building if you want uploads to reach your local API.</li>
          <li>Open any website and use the popup or side panel to run a scan.</li>
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Contributing scans</h2>
        <p className="mt-3">
          Uploading scans is opt-in. Enable <strong>Contribute anonymous scans</strong> in the popup or side panel.
          Uploaded data excludes cookie values and credentials. View contributed profiles here on the{' '}
          <Link to="/rankings" className="text-blue-700 underline">rankings page</Link>.
        </p>
      </section>
    </div>
  )
}
