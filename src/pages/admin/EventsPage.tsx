import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useFreshToken } from '@/lib/useFreshToken'

interface EventSummary {
  id: string
  couple_names: string
  wedding_date: string | null
  status: 'pending_setup' | 'draft' | 'active' | 'paused' | 'reception_live' | 'archived' | 'expired'
  couple_email: string | null
  allowed_modes: string[]
  photoCount: number
}

const STATUS_LABEL: Record<string, string> = {
  pending_setup:  'Setup Pending',
  draft:          'Draft',
  active:         'Active',
  paused:         'Paused',
  reception_live: 'Live',
  archived:       'Archived',
  expired:        'Expired',
}

const STATUS_COLOR: Record<string, string> = {
  pending_setup:  'text-amber-film/80',
  draft:          'text-cream/30',
  active:         'text-green-400/80',
  paused:         'text-cream/30',
  reception_live: 'text-amber-400/90',
  archived:       'text-cream/20',
  expired:        'text-cream/20',
}

export default function EventsPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<EventSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(false)
  const [signedOut, setSignedOut] = useState(false)
  const [quickBusy, setQuickBusy] = useState(false)
  const tokenRef = useRef<string | null>(null)
  useFreshToken(tokenRef)

  useEffect(() => {
    async function load() {
      if (!supabase) { setAuthError(true); return }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setSignedOut(true); setLoading(false); return }
      tokenRef.current = session.access_token

      const res = await fetch('/api/admin/events', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })

      if (res.status === 401) { setSignedOut(true); setLoading(false); return }
      if (!res.ok) { setAuthError(true); setLoading(false); return }

      setEvents(await res.json())
      setLoading(false)
    }
    load()
  }, [navigate])

  if (signedOut) return (
    <div className="min-h-dvh bg-ink flex flex-col items-center justify-center gap-5">
      <p className="text-sans text-cream/50 text-sm">You are not signed in.</p>
      <button onClick={() => navigate('/admin/login')}
        className="px-6 py-3 rounded-full bg-cream text-ink text-sans text-sm font-medium tracking-widest uppercase">
        Sign in
      </button>
    </div>
  )

  if (authError) return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <p className="text-sans text-cream/40 text-sm">Failed to load. Check your connection.</p>
    </div>
  )

  if (loading) return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-cream/20 border-t-cream/60 animate-spin" />
    </div>
  )

  async function quickEvent() {
    if (quickBusy) return
    setQuickBusy(true)
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenRef.current}` },
        body: JSON.stringify({ coupleNames: `Quick event ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` }),
      })
      if (res.ok) { const d = await res.json(); navigate(`/admin/events/${d.id}`); return }
      if (res.status === 401) { setSignedOut(true) }
    } finally { setQuickBusy(false) }
  }

  const pending  = events.filter(w => w.status === 'pending_setup')
  const active   = events.filter(w => w.status === 'active' || w.status === 'reception_live')
  const drafts   = events.filter(w => w.status === 'draft' || w.status === 'paused')
  const archived = events.filter(w => w.status === 'archived' || w.status === 'expired')

  return (
    <div className="min-h-dvh bg-ink">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-ink/90 backdrop-blur-md border-b border-cream/5 px-5 py-4 flex items-center justify-between">
        <div>
          <p className="text-mono text-cream/25 text-[9px] tracking-[0.35em] uppercase">Reverie · Admin</p>
          <h1 className="text-serif text-cream text-lg font-normal mt-0.5">Events</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admin/health')}
            className="text-sans text-cream/30 text-[11px] tracking-widest uppercase hover:text-cream/50 transition-colors touch-manipulation"
          >
            Health
          </button>
          <button
            onClick={() => navigate('/admin/login')}
            className="text-sans text-cream/30 text-[11px] tracking-widest uppercase hover:text-cream/50 transition-colors touch-manipulation"
          >
            Set password
          </button>
          <button
            onClick={quickEvent} disabled={quickBusy}
            className="text-sans text-cream/60 text-[11px] tracking-widest uppercase hover:text-cream/80 transition-colors touch-manipulation disabled:opacity-40"
          >
            {quickBusy ? 'Creating...' : 'Quick event'}
          </button>
          <button
            onClick={() => navigate('/admin/events/new')}
            className="px-4 py-2 rounded-full bg-cream text-ink text-sans text-xs font-medium tracking-widest uppercase active:scale-95 transition-transform touch-manipulation"
          >
            + New
          </button>
        </div>
      </div>

      <div className="px-5 py-4 flex flex-col gap-1">

        {events.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-serif text-cream/30 text-xl italic">No events yet</p>
            <button
              onClick={() => navigate('/admin/events/new')}
              className="mt-6 px-6 py-3 rounded-full bg-cream text-ink text-sans text-sm font-medium tracking-widest uppercase"
            >
              Create first event
            </button>
          </div>
        )}

        {[{ label: 'Setup Pending', items: pending }, { label: 'Active', items: active }, { label: 'Drafts & Paused', items: drafts }, { label: 'Archived', items: archived }]
          .filter(g => g.items.length > 0)
          .map(group => (
            <div key={group.label} className="mb-6">
              <p className="text-mono text-cream/25 text-[9px] tracking-[0.3em] uppercase mb-2 px-1">
                {group.label}
              </p>
              <div className="flex flex-col gap-1">
                {group.items.map(w => (
                  <EventRow key={w.id} event={w} onClick={() => navigate(`/admin/events/${w.id}`)} />
                ))}
              </div>
            </div>
          ))
        }
      </div>
    </div>
  )
}

function EventRow({ event, onClick }: { event: EventSummary; onClick: () => void }) {
  const dateStr = event.wedding_date
    ? new Date(event.wedding_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    : 'Event'

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-ink-light rounded-xl px-4 py-3.5 flex items-center justify-between gap-3 active:opacity-70 transition-opacity touch-manipulation"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className={`text-sans text-[11px] font-medium shrink-0 ${STATUS_COLOR[event.status]}`}>
          ● {STATUS_LABEL[event.status]}
        </span>
        <span className="text-sans text-cream text-sm truncate">{event.couple_names}</span>
      </div>
      <div className="flex items-center gap-3 shrink-0 text-right">
        <span className="text-mono text-cream/30 text-[11px]">{dateStr}</span>
        <span className="text-mono text-cream/40 text-[11px]">{event.photoCount} 📷</span>
        <span className="text-cream/30 text-xs">›</span>
      </div>
    </button>
  )
}
