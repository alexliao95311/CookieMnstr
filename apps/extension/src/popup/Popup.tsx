import { ScoreCard } from '../components/ScoreCard'
import { useActiveScan } from '../lib/useActiveScan'

export function Popup() {
  const { domain, result, loading } = useActiveScan()

  function openSidePanel() {
    chrome.windows.getCurrent((window) => {
      if (window.id !== undefined) chrome.sidePanel.open({ windowId: window.id })
    })
  }

  return (
    <div className="flex w-80 flex-col gap-3 p-4">
      <h1 className="text-lg font-semibold text-neutral-900">
        Cookie<span className="text-golden">Mnstr</span>
      </h1>

      {loading && <p className="text-sm text-neutral-500">Scanning…</p>}

      {!loading && !domain && (
        <p className="text-sm text-neutral-500">Open a website to see its privacy scan.</p>
      )}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && <ScoreCard score={result.score} domain={domain} />}

      <button
        type="button"
        onClick={openSidePanel}
        className="rounded-md border-2 border-golden bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
      >
        View full report
      </button>
      </main>

      <footer className="border-t border-border bg-surface/70 px-4 py-2 text-center text-[10px] text-muted">
        Privacy signals, not legal advice.
      </footer>
    </div>
  )
}
