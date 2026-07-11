import type { PageInfo } from '../types/messages'
import type { PolicyAnalyzeResponse } from '../types/policyAnalysis'
import type { ScanResult } from '../types/scans'

const SCAN_KEY_PREFIX = 'scan:'
const CONTRIBUTE_KEY = 'settings:contributeScans'
const TAB_PAGE_INFO_PREFIX = 'tabPageInfo:'
const POLICY_ANALYSIS_PREFIX = 'policyAnalysis:'

function scanKey(domain: string): string {
  return `${SCAN_KEY_PREFIX}${domain}`
}

function tabPageInfoKey(tabId: number): string {
  return `${TAB_PAGE_INFO_PREFIX}${tabId}`
}

function policyAnalysisKey(policyUrl: string): string {
  return `${POLICY_ANALYSIS_PREFIX}${policyUrl}`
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
  return stored[scanKey(domain)] as ScanResult | undefined
}

/** Cached by policy URL (session-scoped) so any `PolicyAiAnalysis` instance
 * — the side panel's compact card or the full-page "open in new tab" view —
 * can show an already-fetched analysis immediately instead of requiring the
 * user to re-run it. */
export async function saveCachedPolicyAnalysis(policyUrl: string, analysis: PolicyAnalyzeResponse): Promise<void> {
  await chrome.storage.session.set({ [policyAnalysisKey(policyUrl)]: analysis })
}

export async function getCachedPolicyAnalysis(policyUrl: string): Promise<PolicyAnalyzeResponse | undefined> {
  const key = policyAnalysisKey(policyUrl)
  const stored = await chrome.storage.session.get(key)
  return stored[key] as PolicyAnalyzeResponse | undefined
}

export async function getContributeScansSetting(): Promise<boolean> {
  const stored = await chrome.storage.sync.get(CONTRIBUTE_KEY)
  return Boolean(stored[CONTRIBUTE_KEY])
}

export async function setContributeScansSetting(enabled: boolean): Promise<void> {
  await chrome.storage.sync.set({ [CONTRIBUTE_KEY]: enabled })
}
