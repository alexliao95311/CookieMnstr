import { ContributePanel } from '../components/ContributePanel'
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
    <div className="flex w-80 flex-col bg-page">
      <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-imperial text-lg text-golden shadow-sm" aria-hidden="true">
          ●
        </span>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-imperial">CookieMnstr</h1>
          <p className="text-[11px] text-muted">Privacy signals at a glance</p>
        </div>
      </header>

      <main className="flex flex-col gap-3 p-4">

      {loading && <p className="text-sm text-neutral-500">Scanning…</p>}

      {!loading && !domain && (
        <p className="text-sm text-neutral-500">Open a website to see its privacy scan.</p>
      )}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && <ScoreCard score={result.score} domain={domain} />}

      <ContributePanel domain={domain} />

      <button
        type="button"
        onClick={openSidePanel}
        className="rounded-lg bg-imperial px-3 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-imperial-light"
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
