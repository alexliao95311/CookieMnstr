export function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-neutral-700 sm:px-6">
      <h1 className="text-3xl font-semibold text-neutral-900">Methodology</h1>
      <p className="mt-4">
        CookieMnstr compares three layers for every scanned website: what it stores (cookies), what tracking
        technologies it loads, and what its privacy policy says. Findings use neutral language such as
        “possible disclosure gap” or “not clearly identified.” They are not legal conclusions.
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Scoring categories</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li><strong>Trackers (30 points):</strong> Advertising, analytics, and session-recording technologies detected on the page.</li>
          <li><strong>Cookie practices (25 points):</strong> Advertising cookies, long-lived persistence, and missing Secure flags.</li>
          <li><strong>Consent banner (20 points):</strong> Missing banner, hidden reject paths, preselected categories, and visual prominence issues.</li>
          <li><strong>Transparency (15 points):</strong> Whether a credible privacy policy link could be discovered.</li>
          <li><strong>Policy comparison (variable):</strong> Deterministic behavior-versus-policy warnings after structured policy analysis.</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Every deduction includes</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>A rule ID for traceability</li>
          <li>Points deducted from a starting score of 100</li>
          <li>A plain-language title and explanation</li>
          <li>Observed and/or policy evidence when available</li>
          <li>A confidence level (low, medium, or high)</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">How data is collected</h2>
        <p className="mt-3">
          Scans are contributed voluntarily through the Chrome extension. The extension inspects cookies,
          tracker requests, consent-banner UI, and policy links locally. Cookie values, credentials, and
          browsing history are stripped before any optional upload. Policy text is fetched server-side only
          from submitted policy URLs and analyzed separately from cookie data.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Privacy protections</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Extension uploads are opt-in and off by default.</li>
          <li>The API rejects payloads containing cookie values, tokens, or credentials.</li>
          <li>Policy analysis logs token usage but never logs full policy text in application logs.</li>
          <li>Demonstration records on this site are clearly labeled.</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-neutral-900">Limitations</h2>
        <p className="mt-3">
          CookieMnstr does not determine legal compliance, replace privacy counsel, confirm every byte
          transmitted, or guarantee that a policy is accurate. Behavior can vary by region, login state,
          consent choice, and time of scan. Rankings only reflect websites with submitted scans — empty
          categories are not fabricated.
        </p>
      </section>
    </div>
  )
}
