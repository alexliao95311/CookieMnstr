import { classifyCookieName, describeCookieName } from '../data/cookiePatterns'
import { classifyCookieName } from '../data/cookiePatterns'
import { submitScan } from '../lib/api'
import { computeScore } from '../lib/scoring'
import {
  getContributeScansSetting,
  getScanResult,
  savePageInfoForTab,
  saveScanResult,
  setContributeScansSetting,
} from '../lib/storage'
import type { CookieCategory, CookieCounts, CookieMetadata, CookieScanResult } from '../types/cookies'
import type { ExtensionMessage, MessageResponse } from '../types/messages'
import type { ScanResult } from '../types/scans'
import type { UploadStatus } from '../types/upload'

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

const pendingPayloads = new Map<string, ExtensionMessage & { type: 'CONTENT_SCAN_RESULT' }>()
const uploadStatusByDomain = new Map<string, UploadStatus>()

function emptyCategoryCounts(): Record<CookieCategory, number> {
  return { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 }
}

function setUploadStatus(domain: string, status: UploadStatus): void {
  uploadStatusByDomain.set(domain, status)
  chrome.runtime
    .sendMessage({ type: 'UPLOAD_STATUS_UPDATED', domain, status } satisfies ExtensionMessage)
    .catch(() => {})
}

function getAllCookies(domain: string): Promise<chrome.cookies.Cookie[]> {
  return new Promise((resolve, reject) => {
    chrome.cookies.getAll({ domain }, (cookies) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
        return
      }
      resolve(cookies)
    })
  })
}

function toCookieMetadata(cookie: chrome.cookies.Cookie): CookieMetadata {
  return {
    name: cookie.name,
    domain: cookie.domain,
    path: cookie.path,
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
    sameSite: cookie.sameSite,
    session: cookie.session,
    expirationDate: cookie.expirationDate,
    hostOnly: cookie.hostOnly,
    category: classifyCookieName(cookie.name),
    purpose: describeCookieName(cookie.name),
  }
}

function countCookies(cookies: CookieMetadata[]): CookieCounts {
  const nowSeconds = Date.now() / 1000
  const counts: CookieCounts = {
    total: cookies.length,
    sessionCount: 0,
    persistentCount: 0,
    overThirtyDaysCount: 0,
    overOneYearCount: 0,
    secureCount: 0,
    httpOnlyCount: 0,
    byCategory: emptyCategoryCounts(),
  }

  for (const cookie of cookies) {
    counts.byCategory[cookie.category] += 1
    if (cookie.secure) counts.secureCount += 1
    if (cookie.httpOnly) counts.httpOnlyCount += 1

    if (cookie.session) {
      counts.sessionCount += 1
      continue
    }
    counts.persistentCount += 1
    if (cookie.expirationDate && cookie.expirationDate - nowSeconds > THIRTY_DAYS_SECONDS) {
      counts.overThirtyDaysCount += 1
    }
    if (cookie.expirationDate && cookie.expirationDate - nowSeconds > ONE_YEAR_SECONDS) {
      counts.overOneYearCount += 1
    }
  }

  return counts
}

async function getCookieScan(domain: string): Promise<CookieScanResult> {
  try {
    const rawCookies = await getAllCookies(domain)
    const cookies = rawCookies.map(toCookieMetadata)
    return { status: 'ok', domain, cookies, counts: countCookies(cookies) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const status = /permission/i.test(message) ? 'permission_denied' : 'error'
    return { status, domain, cookies: [], counts: countCookies([]), error: message }
  }
}

async function buildScanResult(domain: string): Promise<ScanResult> {
  const cookieScan = await getCookieScan(domain)
  const pending = pendingPayloads.get(domain)
  const trackers = pending?.payload.trackers ?? []
  const emptyGroup = { best: null, candidates: [] }
  const policy = pending?.payload.policy ?? {
    privacyPolicy: emptyGroup,
    terms: emptyGroup,
    cookiePolicy: emptyGroup,
    privacyChoices: emptyGroup,
  }
  const consentBanner = pending?.payload.consentBanner ?? { detected: false, actions: [], warnings: [] }

  const score = computeScore({ trackers, cookieCounts: cookieScan.counts, consentBanner, policy })

  return {
    domain,
    scannedAt: new Date().toISOString(),
    cookieScan,
    trackers,
    policy,
    consentBanner,
    score,
  }
}

async function maybeUploadScan(domain: string, result: ScanResult): Promise<void> {
  const enabled = await getContributeScansSetting()
  if (!enabled) {
    setUploadStatus(domain, 'not_shared')
    return
  }

  setUploadStatus(domain, 'uploading')
  try {
    await submitScan(result)
    setUploadStatus(domain, 'shared')
  } catch {
    setUploadStatus(domain, 'failed')
  }
const BADGE_COLORS: Record<ScanResult['score']['grade'], string> = {
  A: '#059669',
  B: '#65a30d',
  C: '#d97706',
  D: '#ea580c',
  F: '#dc2626',
}

/** Chrome does not allow extensions to programmatically open the popup or
 * side panel outside of a user gesture, so the toolbar badge is the
 * automatic, gesture-free way to surface "the scan just finished" the
 * instant a site loads. */
async function updateBadgeForTab(tabId: number, grade: ScanResult['score']['grade']): Promise<void> {
  await chrome.action.setBadgeText({ tabId, text: grade })
  await chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLORS[grade] })
}

async function refreshScan(domain: string): Promise<ScanResult> {
  const result = await buildScanResult(domain)
  await saveScanResult(result)

  void maybeUploadScan(domain, result)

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
    const tabId = sender.tab?.id
    refreshScan(message.domain).then((result) => {
      if (tabId !== undefined) updateBadgeForTab(tabId, result.score.grade).catch(() => {})
      sendResponse({ ok: true } satisfies MessageResponse)
    })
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

  if (message.type === 'GET_CONTRIBUTE_SETTING') {
    getContributeScansSetting().then((enabled) => {
      sendResponse({ ok: true, contributeEnabled: enabled } satisfies MessageResponse)
    })
    return true
  }

  if (message.type === 'SET_CONTRIBUTE_SETTING') {
    setContributeScansSetting(message.enabled).then(() => {
      sendResponse({ ok: true, contributeEnabled: message.enabled } satisfies MessageResponse)
    })
    return true
  }

  if (message.type === 'GET_UPLOAD_STATUS') {
    const status = uploadStatusByDomain.get(message.domain) ?? 'not_shared'
    sendResponse({ ok: true, uploadStatus: status } satisfies MessageResponse)
    return true
  }

  return false
})
