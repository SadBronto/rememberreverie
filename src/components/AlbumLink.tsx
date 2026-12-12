import { useCallback, useEffect, useState } from 'react'

// Admin: create, copy or turn off the private "here is your album" link for an event.
export default function AlbumLink({ eventId, getToken }: { eventId: string; getToken: () => string | null }) {
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const endpoint = `/api/admin/album?id=${eventId}`
  const headers = useCallback(() => ({ Authorization: `Bearer ${getToken() ?? ''}`, 'Content-Type': 'application/json' }), [getToken])

  useEffect(() => {
    fetch(endpoint, { headers: headers() }).then(async r => { if (r.ok) setToken((await r.json()).token) }).catch(() => {})
  }, [endpoint, headers])

  async function act(op: 'create' | 'revoke') {
    setBusy(true)
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: headers(), body: JSON.stringify({ op }) })
      if (r.ok) setToken((await r.json()).token)
    } finally { setBusy(false) }
  }

  const link = token ? `${window.location.origin}/album/${token}` : ''
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* */ }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sans text-cream/50 text-xs leading-relaxed">
        A private page where anyone with the link can view and download the photos. Hidden and flagged photos are never shown. Turn it off any time.
      </p>
      {!token ? (
        <button onClick={() => act('create')} disabled={busy}
          className="self-start px-4 py-2 rounded-full border border-cream/20 text-cream/70 text-sans text-xs tracking-widest uppercase disabled:opacity-40">
          Create album link
        </button>
      ) : (
        <>
          <input readOnly value={link} onFocus={e => e.currentTarget.select()}
            className="w-full bg-ink-light border border-cream/10 rounded-lg px-3 py-2 text-cream/70 text-mono text-[11px]" />
          <div className="flex items-center gap-4">
            <button onClick={copy} className="px-4 py-2 rounded-full bg-cream text-ink text-sans text-xs tracking-widest uppercase">{copied ? 'Copied' : 'Copy link'}</button>
            <a href={link} target="_blank" rel="noreferrer" className="text-cream/50 text-sans text-xs tracking-widest uppercase">Open</a>
            <button onClick={() => { if (confirm('Turn off this link? Anyone who has it will lose access.')) void act('revoke') }} disabled={busy}
              className="text-red-300/70 text-sans text-xs tracking-widest uppercase disabled:opacity-40">Turn off</button>
          </div>
        </>
      )}
    </div>
  )
}
