import { classifyCookieName } from '../data/cookiePatterns'
import { computeScore } from '../lib/scoring'
import {
  getContributeScansSetting,
  getScanResult,
  saveScanResult,
  savePageInfoForTab,
} from '../lib/storage'
import { submitScan } from '../lib/api'
import type { CookieCategory, CookieSummary, ScannedCookie } from '../types/cookies'
import type { ExtensionMessage, MessageResponse } from '../types/messages'
import type { ScanResult } from '../types/scans'

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

const pendingPayloads = new Map<string, ExtensionMessage & { type: 'CONTENT_SCAN_RESULT' }>()

function emptyCategoryCounts(): Record<CookieCategory, number> {
  return { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 }
}

async function scanCookiesForDomain(domain: string): Promise<{ cookies: ScannedCookie[]; summary: CookieSummary }> {
  const rawCookies = await chrome.cookies.getAll({ domain })
  const nowSeconds = Date.now() / 1000

  const cookies: ScannedCookie[] = rawCookies.map((cookie) => ({
    name: cookie.name,
    domain: cookie.domain,
    path: cookie.path,
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
    session: cookie.session,
    sameSite: cookie.sameSite,
    expirationDate: cookie.expirationDate,
    firstParty: cookie.domain.replace(/^\./, '') === domain.replace(/^\./, ''),
    category: classifyCookieName(cookie.name),
  }))

  const summary: CookieSummary = {
    total: cookies.length,
    byCategory: emptyCategoryCounts(),
    thirdPartyCount: 0,
    persistentOverOneYearCount: 0,
    insecureCount: 0,
  }

  for (const cookie of cookies) {
    summary.byCategory[cookie.category] += 1
    if (!cookie.firstParty) summary.thirdPartyCount += 1
    if (!cookie.secure) summary.insecureCount += 1
    if (!cookie.session && cookie.expirationDate && cookie.expirationDate - nowSeconds > ONE_YEAR_SECONDS) {
      summary.persistentOverOneYearCount += 1
    }
  }

  return { cookies, summary }
}

async function buildScanResult(domain: string): Promise<ScanResult> {
  const { cookies, summary } = await scanCookiesForDomain(domain)
  const pending = pendingPayloads.get(domain)
  const trackers = pending?.payload.trackers ?? []
  const policy = pending?.payload.policy ?? { best: null, candidates: [] }
  const consentBanner = pending?.payload.consentBanner ?? { detected: false, signals: [] }

  const score = computeScore({ trackers, cookieSummary: summary, consentBanner, policy })

  return {
    domain,
    scannedAt: new Date().toISOString(),
    cookies,
    cookieSummary: summary,
    trackers,
    policy,
    consentBanner,
    score,
  }
}

async function refreshScan(domain: string): Promise<ScanResult> {
  const result = await buildScanResult(domain)
  await saveScanResult(result)

  if (await getContributeScansSetting()) {
    submitScan(result).catch(() => {
      // Contribution is best-effort and must never block the local scan.
    })
  }

  chrome.runtime.sendMessage({ type: 'SCAN_RESULT_UPDATED', domain, result } satisfies ExtensionMessage).catch(() => {})
  return result
}

chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  if (message.type === 'PAGE_INFO') {
    if (sender.tab?.id !== undefined) {
      savePageInfoForTab(sender.tab.id, message.payload).then(() => {
        sendResponse({ ok: true } satisfies MessageResponse)
      })
      return true
    }
    sendResponse({ ok: false, error: 'No tab id on sender' } satisfies MessageResponse)
    return false
  }

  if (message.type === 'CONTENT_SCAN_RESULT') {
    pendingPayloads.set(message.domain, message)
    refreshScan(message.domain).then(() => sendResponse({ ok: true } satisfies MessageResponse))
    return true
  }

  if (message.type === 'GET_SCAN_RESULT') {
    getScanResult(message.domain).then((result) => {
      sendResponse({ ok: true, result } satisfies MessageResponse)
    })
    return true
  }

  if (message.type === 'REQUEST_RESCAN') {
    refreshScan(message.domain).then((result) => {
      sendResponse({ ok: true, result } satisfies MessageResponse)
    })
    return true
  }

  return false
})
