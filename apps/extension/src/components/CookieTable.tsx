import type { ScannedCookie } from '../types/cookies'

export function CookieTable({ cookies }: { cookies: ScannedCookie[] }) {
  if (cookies.length === 0) {
    return <p className="text-sm text-neutral-500">No cookies detected for this site.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-neutral-200 text-neutral-500">
          <th className="py-2 pr-2 font-medium">Name</th>
          <th className="py-2 pr-2 font-medium">Category</th>
          <th className="py-2 pr-2 font-medium">Party</th>
          <th className="py-2 font-medium">Persistent</th>
        </tr>
      </thead>
      <tbody>
        {cookies.map((cookie) => (
          <tr key={`${cookie.domain}:${cookie.name}`} className="border-b border-neutral-100">
            <td className="py-2 pr-2 font-mono text-xs">{cookie.name}</td>
            <td className="py-2 pr-2 capitalize">{cookie.category}</td>
            <td className="py-2 pr-2">{cookie.firstParty ? 'First-party' : 'Third-party'}</td>
            <td className="py-2">{cookie.session ? 'Session' : 'Persistent'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
