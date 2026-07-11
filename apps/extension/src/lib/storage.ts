import type { ScanResult } from '../types/scans'

const SCAN_KEY_PREFIX = 'scan:'
const CONTRIBUTE_KEY = 'settings:contributeScans'

function scanKey(domain: string): string {
  return `${SCAN_KEY_PREFIX}${domain}`
}

export async function saveScanResult(result: ScanResult): Promise<void> {
  await chrome.storage.local.set({ [scanKey(result.domain)]: result })
}

export async function getScanResult(domain: string): Promise<ScanResult | undefined> {
  const stored = await chrome.storage.local.get(scanKey(domain))
  return stored[scanKey(domain)] as ScanResult | undefined
}

export async function getContributeScansSetting(): Promise<boolean> {
  const stored = await chrome.storage.sync.get(CONTRIBUTE_KEY)
  return Boolean(stored[CONTRIBUTE_KEY])
}

export async function setContributeScansSetting(enabled: boolean): Promise<void> {
  await chrome.storage.sync.set({ [CONTRIBUTE_KEY]: enabled })
}
