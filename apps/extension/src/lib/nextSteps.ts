import type { ScanResult } from '../types/scans'
import { normalizeScanResult } from './normalizeScanResult'

export type NextStepPriority = 'high' | 'medium' | 'low'

export interface NextStep {
  id: string
  priority: NextStepPriority
  title: string
  detail: string
}

const PRIORITY_ORDER: Record<NextStepPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

function addStep(steps: Map<string, NextStep>, step: NextStep) {
  const existing = steps.get(step.id)
  if (!existing || PRIORITY_ORDER[step.priority] < PRIORITY_ORDER[existing.priority]) {
    steps.set(step.id, step)
  }
}

function consentSteps(result: ScanResult, steps: Map<string, NextStep>) {
  const { consentBanner } = result
  const actions = consentBanner.actions ?? []
  const warnings = consentBanner.warnings ?? []
  const hasReject = actions.some((a) => a.type === 'reject_all')
  const hasPreferences = actions.some((a) => a.type === 'manage_preferences')

  if (!consentBanner.detected) {
    addStep(steps, {
      id: 'consent-missing',
      priority: 'medium',
      title: 'Limit what this site can store',
      detail: 'No cookie banner was found. Use your browser’s privacy or tracking-protection settings for this site.',
    })
    return
  }

  if (hasReject) {
    addStep(steps, {
      id: 'consent-reject-all',
      priority: 'high',
      title: 'Click “Reject all” on the cookie banner',
      detail: 'This site offers a reject option. Use it instead of “Accept all” to block non-essential cookies.',
    })
  } else if (hasPreferences) {
    addStep(steps, {
      id: 'consent-manage',
      priority: 'high',
      title: 'Open cookie preferences and turn off marketing & analytics',
      detail: 'Use “Manage preferences” and disable advertising, analytics, and non-essential categories before saving.',
    })
  }

  for (const warning of warnings) {
    switch (warning.type) {
      case 'no_visible_reject':
        addStep(steps, {
          id: 'consent-no-reject',
          priority: 'high',
          title: 'Do not click “Accept all”',
          detail: 'No clear reject button was found. Look for “Manage cookies”, “Settings”, or a small preferences link.',
        })
        break
      case 'reject_requires_more_steps':
        addStep(steps, {
          id: 'consent-reject-hidden',
          priority: 'high',
          title: 'Use cookie settings — reject is buried',
          detail: 'Rejecting takes extra clicks. Open preferences and disable non-essential cookies manually.',
        })
        break
      case 'accept_visually_prominent':
        addStep(steps, {
          id: 'consent-accept-prominent',
          priority: 'medium',
          title: 'Skip the big “Accept” button',
          detail: 'Accept is styled more prominently than reject. Find the smaller reject or preferences option.',
        })
        break
      case 'preselected_nonessential':
        addStep(steps, {
          id: 'consent-preselected',
          priority: 'high',
          title: 'Uncheck pre-selected marketing & analytics boxes',
          detail: 'Non-essential cookies are pre-ticked. Turn them off before you save or continue.',
        })
        break
      case 'blocks_page_access':
        addStep(steps, {
          id: 'consent-blocks',
          priority: 'high',
          title: 'Avoid entering personal info until you’ve set cookie choices',
          detail: 'The banner may block the page until you interact. Prefer reject or minimal cookies if possible.',
        })
        break
      case 'manipulative_wording':
        addStep(steps, {
          id: 'consent-wording',
          priority: 'medium',
          title: 'Read the cookie banner carefully before clicking',
          detail: 'The banner uses wording that nudges you toward accepting. Choose the least permissive option.',
        })
        break
    }
  }
}

function trackerSteps(result: ScanResult, steps: Map<string, NextStep>) {
  const advertising = result.trackers.filter((t) => t.category === 'advertising')
  const sessionRecording = result.trackers.filter((t) => t.category === 'session_recording')
  const analytics = result.trackers.filter((t) => t.category === 'analytics')
  const highRisk = result.trackers.filter((t) => t.riskLevel === 'high')

  if (sessionRecording.length > 0) {
    const names = sessionRecording.map((t) => t.provider).join(', ')
    addStep(steps, {
      id: 'trackers-session-recording',
      priority: 'high',
      title: 'Avoid typing sensitive info in forms on this page',
      detail: `Session recording detected (${names}). Passwords, health, or financial details may be captured.`,
    })
  }

  if (advertising.length > 0) {
    const names = advertising.map((t) => t.provider).join(', ')
    addStep(steps, {
      id: 'trackers-advertising',
      priority: 'medium',
      title: 'Skip personalized ads and marketing sign-ups',
      detail: `${names} may build an ad profile. Avoid “Subscribe” / newsletter prompts unless you want marketing emails.`,
    })
    addStep(steps, {
      id: 'trackers-unsubscribe-later',
      priority: 'low',
      title: 'Unsubscribe from marketing later if you signed up',
      detail: 'If you already joined a mailing list here, use the unsubscribe link in future emails from this brand.',
    })
  }

  if (analytics.length > 0) {
    const names = analytics.map((t) => t.provider).join(', ')
    addStep(steps, {
      id: 'trackers-analytics',
      priority: 'low',
      title: 'Know that your browsing here may be measured',
      detail: `Analytics tools detected (${names}). Avoid actions you wouldn’t want counted in site statistics.`,
    })
  }

  if (highRisk.length > 0 && advertising.length === 0 && sessionRecording.length === 0) {
    addStep(steps, {
      id: 'trackers-high-risk',
      priority: 'medium',
      title: 'Be cautious with links and downloads on this page',
      detail: `High-risk trackers detected (${highRisk.map((t) => t.provider).join(', ')}). Stick to official site navigation.`,
    })
  }
}

function cookieSteps(result: ScanResult, steps: Map<string, NextStep>) {
  const { counts } = result.cookieScan
  if (result.cookieScan.status !== 'ok') return

  if (counts.byCategory.advertising > 0) {
    addStep(steps, {
      id: 'cookies-advertising',
      priority: 'medium',
      title: 'Clear advertising cookies for this site in your browser',
      detail: `${counts.byCategory.advertising} advertising cookie(s) found. Remove them in browser settings if you don’t want ad tracking.`,
    })
  }

  if (counts.overOneYearCount > 0) {
    addStep(steps, {
      id: 'cookies-long-lived',
      priority: 'medium',
      title: 'Delete long-lived cookies periodically',
      detail: `${counts.overOneYearCount} cookie(s) last over a year. They can identify you across return visits.`,
    })
  }
}

function policySteps(result: ScanResult, steps: Map<string, NextStep>) {
  const privacy = result.policy.privacyPolicy.best
  const choices = result.policy.privacyChoices.best

  if (!privacy) {
    addStep(steps, {
      id: 'policy-missing',
      priority: 'high',
      title: 'Don’t enter personal or payment details yet',
      detail: 'No privacy policy link was found on this page. Look for one before sharing your information.',
    })
    return
  }

  if (choices) {
    addStep(steps, {
      id: 'policy-choices',
      priority: 'medium',
      title: 'Use the “Do not sell / privacy choices” link',
      detail: 'This site lists a privacy-choices page. Open it to opt out of data sales or targeted ads if available.',
    })
  }

  if (privacy.score < 40) {
    addStep(steps, {
      id: 'policy-weak-link',
      priority: 'low',
      title: 'Read the privacy policy before creating an account',
      detail: 'The policy link looked hard to find. Confirm how your data is used before signing up.',
    })
  }
}

function baselineSteps(result: ScanResult, steps: Map<string, NextStep>) {
  const privacy = result.policy.privacyPolicy.best

  if (privacy) {
    addStep(steps, {
      id: 'baseline-read-policy',
      priority: 'medium',
      title: 'Read the privacy policy before sharing personal info',
      detail: `Policy link found: ${privacy.url}. Check what data is collected before signing up or paying.`,
    })
  }

  const cookieCount = result.cookieScan.counts.total
  const trackerCount = result.trackers.length
  if (cookieCount > 0 || trackerCount > 0) {
    addStep(steps, {
      id: 'baseline-review-detection',
      priority: 'low',
      title: 'Review what this site stores and loads',
      detail: `${cookieCount} cookie(s) and ${trackerCount} tracker(s) detected. Open the full report for details.`,
    })
  }
}

export function generateNextSteps(raw: ScanResult): NextStep[] {
  const result = normalizeScanResult(raw)
  if (!result) return []

  const steps = new Map<string, NextStep>()

  consentSteps(result, steps)
  trackerSteps(result, steps)
  cookieSteps(result, steps)
  policySteps(result, steps)
  baselineSteps(result, steps)

  const sorted = [...steps.values()].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  )

  return sorted.slice(0, 6)
}
