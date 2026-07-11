import { useEffect, useRef, useState } from 'react'
import type { ScanResult } from '../types/scans'
import { normalizeScanResult } from '../lib/normalizeScanResult'

function getActiveTabDomain(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      try {
        resolve(tab?.url ? new URL(tab.url).hostname : null)
      } catch {
        resolve(null)
      }
    })
  })
}

/** Tracks the active tab's domain and its scan result, kept in sync as the
 * user switches tabs or navigates within the same tab (important for the
 * side panel, which stays open across navigation unlike the popup). */
export function useActiveScan() {
  const [domain, setDomain] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(true)
  const domainRef = useRef<string | null>(null)

  useEffect(() => {
    function refreshActiveDomain() {
      getActiveTabDomain().then((activeDomain) => {
        if (activeDomain !== domainRef.current) {
          domainRef.current = activeDomain
          setDomain(activeDomain)
        }
      })
    }

    refreshActiveDomain()

    function onUpdated(_tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo) {
      if (changeInfo.status === 'loading' || changeInfo.url) refreshActiveDomain()
    }

    chrome.tabs.onActivated.addListener(refreshActiveDomain)
    chrome.tabs.onUpdated.addListener(onUpdated)
    return () => {
      chrome.tabs.onActivated.removeListener(refreshActiveDomain)
      chrome.tabs.onUpdated.removeListener(onUpdated)
    }
  }, [])

  useEffect(() => {
    if (!domain) {
      setResult(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setResult(null)

    chrome.runtime.sendMessage({ type: 'GET_SCAN_RESULT', domain }, (response) => {
      if (response?.result) {
        setResult(normalizeScanResult(response.result))
        setLoading(false)
        return
      }
      // No cached scan yet — the page may still be scanning, or predates
      // this extension load. Trigger one instead of leaving the UI stuck.
      chrome.runtime.sendMessage({ type: 'REQUEST_RESCAN', domain }, (rescanResponse) => {
        setResult(normalizeScanResult(rescanResponse?.result ?? null))
        setLoading(false)
      })
    })

    function onMessage(message: { type: string; domain?: string; result?: ScanResult }) {
      if (message.type === 'SCAN_RESULT_UPDATED' && message.domain === domain) {
        setResult(normalizeScanResult(message.result ?? null))
        setLoading(false)
      }
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [domain])

  function rescan() {
    if (!domain) return
    setLoading(true)
    chrome.runtime.sendMessage({ type: 'REQUEST_RESCAN', domain }, (response) => {
      setResult(normalizeScanResult(response?.result ?? null))
      setLoading(false)
    })
  }

  return { domain, result, loading, rescan }
}
