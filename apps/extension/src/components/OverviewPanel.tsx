import { useEffect, useState, type CSSProperties } from 'react'
import type { ScanResult } from '../types/scans'
import { ContributePanel } from './ContributePanel'
import { InfoTip } from './InfoTip'
import { NextStepsPanel } from './NextStepsPanel'
import { generateNextSteps } from '../lib/nextSteps'

const GRADE_COLORS: Record<ScanResult['score']['grade'], string> = {
  A: 'bg-emerald-100 text-emerald-800',
  B: 'bg-lime-100 text-lime-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-orange-100 text-orange-800',
  F: 'bg-red-100 text-red-800',
}

const STATS = [
  {
    key: 'cookies',
    label: 'Cookies',
    info: 'Small files the site stores in your browser to remember logins, settings, or activity.',
    getValue: (r: ScanResult) => r.cookieScan.counts.total,
    format: (v: number | string) => String(v),
  },
  {
    key: 'trackers',
    label: 'Trackers',
    info: 'Third-party scripts or requests — analytics, ads, or session recording — detected on this page.',
    getValue: (r: ScanResult) => r.trackers.length,
    format: (v: number | string) => String(v),
  },
  {
    key: 'consent',
    label: 'Consent banner',
    info: 'Whether a cookie or privacy popup appeared with accept, reject, or manage preferences.',
    getValue: (r: ScanResult) => (r.consentBanner.detected ? 'yes' : 'no'),
    format: (v: number | string) => (v === 'yes' ? 'Detected' : 'Not detected'),
  },
  {
    key: 'warnings',
    label: 'Warnings',
    info: 'Privacy issues that lowered the score — missing policies, weak consent, or risky trackers.',
    getValue: (r: ScanResult) => r.score.deductions.length,
    format: (v: number | string) => String(v),
  },
] as const

function ScoreHero({ score, domain }: { score: ScanResult['score']; domain: string }) {
  const [displayScore, setDisplayScore] = useState(0)
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const targetOffset = circumference - (score.finalScore / 100) * circumference

  useEffect(() => {
    const start = performance.now()
    const duration = 700
    let frame = 0

    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - (1 - progress) ** 3
      setDisplayScore(Math.round(score.finalScore * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score.finalScore])

  return (
    <header className="info-panel animate-fade-up flex items-center justify-center gap-4">
      <div className="score-ring relative flex h-24 w-24 shrink-0 items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#e8f0f6" strokeWidth="5" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#fcca46"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            className="score-ring-progress"
            style={
              {
                '--ring-circumference': circumference,
                '--ring-target': targetOffset,
              } as CSSProperties
            }
          />
        </svg>
        <span className="animate-score-pop text-3xl font-bold text-neutral-900">{displayScore}</span>
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-1.5">
        <span
          className={`animate-fade-up rounded-full px-3 py-0.5 text-xs font-bold tracking-wide ${GRADE_COLORS[score.grade]}`}
          style={{ animationDelay: '0.2s' }}
        >
          Grade {score.grade}
        </span>
        <p
          className="animate-fade-up max-w-full truncate text-sm font-medium text-neutral-900"
          style={{ animationDelay: '0.28s' }}
        >
          {domain}
        </p>
      </div>
    </header>
  )
}

function StatsFlow({ result }: { result: ScanResult }) {
  return (
    <div
      className="info-panel animate-fade-up overflow-visible"
      style={{ animationDelay: '0.12s' }}
    >
      {STATS.map((stat, index) => {
        const raw = stat.getValue(result)
        const display = stat.format(raw)
        const isConsent = stat.key === 'consent'
        const detected = raw === 'yes'

        return (
          <div
            key={stat.key}
            className="animate-slide-in group flex items-center gap-3 border-b border-steel/25 py-2.5 last:border-0"
            style={{ animationDelay: `${180 + index * 90}ms` }}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isConsent
                  ? detected
                    ? 'bg-golden animate-pulse-soft'
                    : 'bg-steel/40'
                  : stat.key === 'warnings' && Number(raw) > 0
                    ? 'bg-orange-400 animate-pulse-soft'
                    : 'bg-steel/60'
              }`}
            />
            <span className="relative min-w-0 flex-1 overflow-visible text-sm text-neutral-600">
              {stat.label}
              <InfoTip label={stat.label} text={stat.info} />
            </span>
            <span
              className={`shrink-0 text-sm font-semibold tabular-nums ${
                isConsent && detected ? 'text-golden' : 'text-neutral-900'
              }`}
            >
              {display}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function OverviewPanel({ result, domain }: { result: ScanResult; domain: string }) {
  return (
    <div className="flex flex-col gap-5">
      <ScoreHero score={result.score} domain={domain} />
      <StatsFlow result={result} />
      <div className="info-panel animate-fade-up" style={{ animationDelay: '0.45s' }}>
        <ContributePanel domain={domain} variant="inline" />
      </div>
      <NextStepsPanel steps={generateNextSteps(result)} />
    </div>
  )
}
