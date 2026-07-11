import { useEffect, useState } from 'react'
import type { UploadStatus } from '../types/upload'

const STATUS_LABELS: Record<UploadStatus, string> = {
  not_shared: 'Not shared',
  uploading: 'Uploading',
  shared: 'Shared',
  failed: 'Failed',
}

const STATUS_STYLES: Record<UploadStatus, string> = {
  not_shared: 'text-neutral-500',
  uploading: 'text-blue-600',
  shared: 'text-golden',
  failed: 'text-red-600',
}

export function ContributePanel({
  domain,
  variant = 'boxed',
}: {
  domain: string | null
  variant?: 'boxed' | 'inline'
}) {
  const [enabled, setEnabled] = useState(false)
  const [status, setStatus] = useState<UploadStatus>('not_shared')

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_CONTRIBUTE_SETTING' }, (response) => {
      if (response?.contributeEnabled !== undefined) {
        setEnabled(response.contributeEnabled)
      }
    })
  }, [])

  useEffect(() => {
    if (!domain) return

    chrome.runtime.sendMessage({ type: 'GET_UPLOAD_STATUS', domain }, (response) => {
      if (response?.uploadStatus) {
        setStatus(response.uploadStatus)
      }
    })

    function onMessage(message: { type?: string; domain?: string; status?: UploadStatus }) {
      if (message.type === 'UPLOAD_STATUS_UPDATED' && message.domain === domain && message.status) {
        setStatus(message.status)
      }
    }

    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [domain])

  function toggleContribution() {
    const next = !enabled
    chrome.runtime.sendMessage({ type: 'SET_CONTRIBUTE_SETTING', enabled: next }, (response) => {
      if (response?.ok) {
        setEnabled(next)
        if (!next) {
          setStatus('not_shared')
        }
      }
    })
  }

  const content = (
    <>
      <label className="flex items-start gap-2.5 text-sm text-neutral-700">
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-3">
      <label className="flex items-start gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={enabled}
          onChange={toggleContribution}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium text-neutral-900">Contribute anonymous scans</span>
          <span className="mt-0.5 block text-xs text-neutral-500">
            Sanitized counts only — cookie values never leave your browser.
          </span>
        </span>
      </label>
      {domain && (
        <p className={`mt-2 text-xs font-medium ${variant === 'inline' ? 'pl-6' : ''} ${STATUS_STYLES[status]}`}>
          Upload status: {STATUS_LABELS[status]}
        </p>
      )}
    </>
  )

  if (variant === 'inline') {
    return <div className="animate-fade-up">{content}</div>
  }

  return (
    <div
      className="card-box animate-card-in rounded-md border border-neutral-200 p-3"
      style={{ animationDelay: '80ms' }}
    >
      {content}
    </div>
  )
}
