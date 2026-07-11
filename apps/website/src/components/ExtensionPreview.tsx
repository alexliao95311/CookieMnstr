export function ExtensionPreview() {
  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-lg font-semibold text-imperial">Preview</h2>
      <p className="mt-1 text-sm text-muted">Click the CookieMnstr icon in Chrome to open the side panel.</p>

      <div className="mt-5 overflow-hidden rounded-lg border border-border">
        <div className="flex items-center gap-2 bg-imperial px-3 py-2">
          <div className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rust/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-steel/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/30" />
          </div>
          <div className="ml-2 flex-1 rounded bg-white/10 px-2.5 py-0.5 text-[10px] text-white/70">
            https://example.com
          </div>
          <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded">
            <img src="/logo.png" alt="" className="h-full w-full object-contain" />
          </div>
        </div>

        <div className="flex">
          <div className="flex-1 bg-surface p-5">
            <div className="h-3 w-2/3 rounded bg-steel/25" />
            <div className="mt-2 h-2 w-full rounded bg-steel/15" />
            <div className="mt-1.5 h-2 w-5/6 rounded bg-steel/15" />
            <div className="mt-5 h-20 rounded border border-border bg-card" />
          </div>

          <div className="w-40 border-l border-border bg-card p-3 sm:w-48">
            <p className="text-[10px] font-semibold uppercase tracking-wide">
              <span className="text-imperial">Cookie</span>
              <span className="text-golden">Mnstr</span>
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xl font-semibold text-imperial">82</span>
              <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-imperial">B</span>
            </div>
            <p className="mt-0.5 text-[9px] text-muted">Privacy Score</p>

            <div className="mt-3 space-y-1.5">
              <PanelRow label="Cookies" value="12" />
              <PanelRow label="Trackers" value="3" />
              <PanelRow label="Banner" value="Detected" />
              <PanelRow label="Policy" value="Found" />
            </div>

            <div className="mt-3 rounded bg-imperial px-2 py-1 text-center text-[9px] font-medium text-white">
              View Full Profile
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted">
        Illustration only. Actual scores depend on the website being scanned.
      </p>
    </section>
  )
}

function PanelRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded bg-surface px-2 py-1">
      <span className="text-[9px] text-muted">{label}</span>
      <span className="text-[9px] font-medium text-imperial">{value}</span>
    </div>
  )
}
