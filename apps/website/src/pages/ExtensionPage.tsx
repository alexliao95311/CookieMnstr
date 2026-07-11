export function ExtensionPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 text-neutral-700">
      <h1 className="text-2xl font-semibold text-neutral-900">Chrome extension</h1>
      <p>
        The CookieMnstr extension inspects the current website for cookies, tracking
        technologies, privacy-policy links, and possible consent-banner dark patterns — entirely
        in your browser. Cookie values and browsing history never leave your device.
      </p>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-neutral-900">Install for development</h2>
        <ol className="list-decimal pl-5">
          <li>
            Clone the repository and build the extension:
            <pre className="mt-2 rounded-md bg-neutral-100 p-3 text-xs">
{`cd apps/extension
npm install
npm run build`}
            </pre>
          </li>
          <li>Open chrome://extensions</li>
          <li>Enable Developer mode</li>
          <li>Click "Load unpacked" and select apps/extension/dist</li>
            <li>Open any website and click the CookieMnstr icon</li>
        </ol>
      </section>
    </div>
  )
}
