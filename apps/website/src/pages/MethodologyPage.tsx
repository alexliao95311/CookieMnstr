export function MethodologyPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 text-neutral-700">
      <h1 className="text-2xl font-semibold text-neutral-900">Methodology</h1>

      <p>
        ConsentCheck compares three layers for every scanned website: what it stores (cookies),
        what tracking technologies it loads, and what its privacy policy says. It does not make
        legal conclusions — it uses neutral language such as "possible disclosure gap" or
        "not clearly disclosed."
      </p>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-neutral-900">Scoring categories</h2>
        <ul className="list-disc pl-5">
          <li>Trackers — 30 points</li>
          <li>Cookie practices — 25 points</li>
          <li>Consent-banner design — 20 points</li>
          <li>Transparency — 15 points</li>
          <li>Security flags — 10 points</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-neutral-900">Every deduction includes</h2>
        <ul className="list-disc pl-5">
          <li>A rule ID</li>
          <li>Points deducted</li>
          <li>A plain-language explanation</li>
          <li>Supporting evidence</li>
          <li>A confidence level</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-neutral-900">Limitations</h2>
        <p>
          ConsentCheck does not determine legal compliance, replace privacy lawyers, confirm
          every piece of data transmitted, or guarantee a privacy policy is accurate. Website
          behavior may vary by region, login status, consent choice, and time of scan.
        </p>
      </section>
    </div>
  )
}
