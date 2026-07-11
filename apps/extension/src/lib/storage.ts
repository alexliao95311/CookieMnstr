import type { PageInfo } from '../types/messages'
import type { ScanResult } from '../types/scans'
import { normalizeScanResult } from './normalizeScanResult'

const SCAN_KEY_PREFIX = 'scan:'
const CONTRIBUTE_KEY = 'settings:contributeScans'
const TAB_PAGE_INFO_PREFIX = 'tabPageInfo:'

function scanKey(domain: string): string {
  return `${SCAN_KEY_PREFIX}${domain}`
}

function tabPageInfoKey(tabId: number): string {
  return `${TAB_PAGE_INFO_PREFIX}${tabId}`
}

/** Session storage clears when the browser closes, which fits "latest page
 * seen in this tab" better than local storage's indefinite persistence. */
export async function savePageInfoForTab(tabId: number, info: PageInfo): Promise<void> {
  await chrome.storage.session.set({ [tabPageInfoKey(tabId)]: info })
}

export async function getPageInfoForTab(tabId: number): Promise<PageInfo | undefined> {
  const key = tabPageInfoKey(tabId)
  const stored = await chrome.storage.session.get(key)
  return stored[key] as PageInfo | undefined
}

export async function saveScanResult(result: ScanResult): Promise<void> {
  await chrome.storage.local.set({ [scanKey(result.domain)]: result })
}

export async function getScanResult(domain: string): Promise<ScanResult | undefined> {
  const stored = await chrome.storage.local.get(scanKey(domain))
  const raw = stored[scanKey(domain)] as ScanResult | undefined
  return normalizeScanResult(raw) ?? undefined
}

export async function getContributeScansSetting(): Promise<boolean> {
  const stored = await chrome.storage.sync.get(CONTRIBUTE_KEY)
  return Boolean(stored[CONTRIBUTE_KEY])
}

export async function setContributeScansSetting(enabled: boolean): Promise<void> {
  await chrome.storage.sync.set({ [CONTRIBUTE_KEY]: enabled })
}
