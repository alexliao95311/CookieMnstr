import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ScoreHistoryPoint } from '../types/history'

function formatChartDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function ScoreHistoryChart({ points }: { points: ScoreHistoryPoint[] }) {
  if (points.length === 0) {
    return <p className="text-sm text-ink/60">Not enough scan history yet.</p>
  }

  const chartData = points.map((point) => ({
    ...point,
    label: formatChartDate(point.scannedAt),
  }))

  return (
    <div className="info-panel h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#84A9C0" opacity={0.4} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#050401' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#050401' }} />
          <Tooltip
            labelFormatter={(_, payload) => {
              const scannedAt = payload?.[0]?.payload?.scannedAt as string | undefined
              return scannedAt ? new Date(scannedAt).toLocaleString() : ''
            }}
          />
          <Line type="monotone" dataKey="score" stroke="#01295F" strokeWidth={2} dot={{ r: 4, fill: '#FCCA46' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
