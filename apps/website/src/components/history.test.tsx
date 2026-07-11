import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PolicyTimeline } from '../components/PolicyTimeline'
import { ScoreHistoryChart } from '../components/ScoreHistoryChart'
import { formatCategoryRank } from '../lib/categoryRank'

describe('formatCategoryRank', () => {
  it('formats a rankable category position', () => {
    expect(
      formatCategoryRank({
        rank: 7,
        totalInCategory: 42,
        categoryLabel: 'shopping',
        isRankable: true,
        message: null,
      }),
    ).toBe('Ranked 7th of 42 shopping sites.')
  })

  it('shows insufficient ranking message', () => {
    expect(
      formatCategoryRank({
        rank: null,
        totalInCategory: 0,
        categoryLabel: 'shopping',
        isRankable: false,
        message: 'Ranking unavailable: insufficient evidence.',
      }),
    ).toBe('Ranking unavailable: insufficient evidence.')
  })
})

describe('ScoreHistoryChart', () => {
  it('renders all score points', () => {
    render(
      <ScoreHistoryChart
        points={[
          { scannedAt: '2026-07-01T12:00:00Z', score: 88 },
          { scannedAt: '2026-07-02T12:00:00Z', score: 91 },
          { scannedAt: '2026-07-03T12:00:00Z', score: 85 },
        ]}
      />,
    )
    expect(screen.queryByText('Not enough scan history yet.')).toBeNull()
  })
})

describe('PolicyTimeline', () => {
  it('shows only meaningful structured changes', () => {
    render(
      <PolicyTimeline
        events={[
          {
            versionId: 2,
            createdAt: '2026-07-02T12:00:00Z',
            policyUrl: 'https://example.com/privacy',
            contentHash: 'hash-2',
            meaningful: true,
            changes: [
              {
                changeType: 'advertising_sharing_added',
                title: 'Advertising sharing added',
                description: 'The newer policy version discloses advertising sharing where the prior version did not.',
                fieldPath: 'data_sharing.advertisers',
                previousValue: 'not_mentioned',
                newValue: 'true',
              },
            ],
          },
        ]}
      />,
    )
    expect(screen.getByText('Advertising sharing added')).toBeTruthy()
    expect(screen.queryByText('baseline')).toBeNull()
  })

  it('explains when no meaningful changes exist', () => {
    render(<PolicyTimeline events={[]} />)
    expect(screen.getByText(/No meaningful policy changes/i)).toBeTruthy()
  })
})
