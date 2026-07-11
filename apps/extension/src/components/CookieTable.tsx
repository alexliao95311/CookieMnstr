import type { CookieMetadata } from '../types/cookies'

export function CookieTable({ cookies }: { cookies: CookieMetadata[] }) {
  if (cookies.length === 0) {
    return <p className="text-sm text-neutral-500">No cookies detected for this site.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-neutral-200 text-neutral-500">
          <th className="py-2 pr-2 font-medium">Name</th>
          <th className="py-2 pr-2 font-medium">Purpose</th>
          <th className="py-2 pr-2 font-medium">Category</th>
          <th className="py-2 pr-2 font-medium">Host-only</th>
          <th className="py-2 pr-2 font-medium">Secure</th>
          <th className="py-2 pr-2 font-medium">HttpOnly</th>
          <th className="py-2 font-medium">Persistent</th>
        </tr>
      </thead>
      <tbody>
        {cookies.map((cookie) => (
          <tr key={`${cookie.domain}:${cookie.name}`} className="border-b border-neutral-100">
            <td className="py-2 pr-2 font-mono text-xs">{cookie.name}</td>
            <td className="py-2 pr-2 max-w-[24rem] text-sm text-neutral-600 break-words">
              {cookie.purpose}
            </td>
            <td className="py-2 pr-2 capitalize text-neutral-700">{cookie.category}</td>
            <td className="py-2 pr-2">{cookie.hostOnly ? 'Yes' : 'No'}</td>
            <td className="py-2 pr-2">{cookie.secure ? 'Yes' : 'No'}</td>
            <td className="py-2 pr-2">{cookie.httpOnly ? 'Yes' : 'No'}</td>
            <td className="py-2">{cookie.session ? 'Session' : 'Persistent'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
