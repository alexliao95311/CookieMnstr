import { describe, expect, it, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { GradeBadge } from '../components/GradeBadge'
import { ScoreBreakdown } from '../components/ScoreBreakdown'
import { DemoBadge } from '../components/DemoBadge'

describe('GradeBadge', () => {
  afterEach(() => cleanup())

  it('renders the grade letter', () => {
    render(<GradeBadge grade="A" />)
    expect(screen.getByText('A')).toBeTruthy()
  })
})

describe('DemoBadge', () => {
  it('labels demonstration data', () => {
    render(<DemoBadge />)
    expect(screen.getByText('Demonstration data')).toBeTruthy()
  })
})

describe('ScoreBreakdown', () => {
  it('renders deductions from backend-shaped findings', () => {
    render(
      <ScoreBreakdown
        breakdown={{
          startingScore: 100,
          finalScore: 91,
          grade: 'A',
          deductions: [
            {
              ruleId: 'TRACKER_ADVERTISING',
              title: '1 advertising tracker(s) detected',
              description: '1 advertising tracker(s) detected',
              evidence: { summary: 'Meta Pixel' },
              pointsDeducted: 3,
              confidence: 'high',
            },
          ],
        }}
      />,
    )
    expect(screen.getAllByText('1 advertising tracker(s) detected').length).toBeGreaterThan(0)
    expect(screen.getByText('-3')).toBeTruthy()
    expect(screen.getByText('91')).toBeTruthy()
  })
})
