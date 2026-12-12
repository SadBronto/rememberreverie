import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

interface AlbumPhoto { id: string; n: number | null; url: string; annotationUrl: string | null }
interface Album { name: string; date: string | null; slug: string; photos: AlbumPhoto[] }

async function fetchBlob(url: string): Promise<Blob> {
  let last: unknown
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { cache: 'reload' })
      if (!r.ok) throw new Error(String(r.status))
      return await r.blob()
    } catch (e) { last = e; await new Promise(r => setTimeout(r, 400 * (i + 1))) }
  }
  throw last
}

// Photo with the signature composited on top (same look as on screen); raw photo on any failure.
async function flatten(p: AlbumPhoto): Promise<Blob> {
  const photo = await fetchBlob(p.url)
  if (!p.annotationUrl) return photo
  try {
    const [a, b] = await Promise.all([createImageBitmap(photo), createImageBitmap(await fetchBlob(p.annotationUrl))])
    const c = document.createElement('canvas'); c.width = a.width; c.height = a.height
    const x = c.getContext('2d')!
    x.drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(b, 0, 0, c.width, c.height)
    return await new Promise<Blob>((res, rej) => c.toBlob(bl => bl ? res(bl) : rej(new Error('x')), 'image/jpeg', 0.95))
  } catch { return photo }
}

function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

// Public, private-link album: view and download. No sign-in.
export default function AlbumPage() {
  const { token } = useParams<{ token: string }>()
  const [album, setAlbum] = useState<Album | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [open, setOpen] = useState<number | null>(null)
  const [zip, setZip] = useState<{ done: number; total: number } | null>(null)

  useEffect(() => {
    fetch(`/api/album?t=${token}`).then(async r => {
      if (!r.ok) { setState('missing'); return }
      setAlbum(await r.json()); setState('ok')
    }).catch(() => setState('missing'))
  }, [token])

  useEffect(() => {
    if (open == null || !album) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen(i => (i == null ? i : Math.min(album.photos.length - 1, i + 1)))
      if (e.key === 'ArrowLeft') setOpen(i => (i == null ? i : Math.max(0, i - 1)))
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, album])

  async function downloadAll() {
    if (!album || zip) return
    setZip({ done: 0, total: album.photos.length })
    try {
      const { default: JSZip } = await import('jszip')
      const z = new JSZip()
      let added = 0
      for (let i = 0; i < album.photos.length; i++) {
        try { z.file(`photo-${String(i + 1).padStart(3, '0')}.jpg`, await flatten(album.photos[i]!)); added++ } catch { /* skip */ }
        setZip({ done: i + 1, total: album.photos.length })
      }
      if (added === 0) { alert('Could not retrieve the photos. Check your connection and try again.'); return }
      const slug = album.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'album'
      save(await z.generateAsync({ type: 'blob' }), `${slug}.zip`)
    } finally { setZip(null) }
  }

  if (state === 'loading') return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-cream/20 border-t-cream/60 animate-spin" />
    </div>
  )
  if (state === 'missing' || !album) return (
    <div className="min-h-dvh bg-ink flex items-center justify-center px-8 text-center">
      <p className="text-serif text-cream/50 text-xl italic">This album link is not active.</p>
    </div>
  )

  const cur = open != null ? album.photos[open] : null
  const dateStr = album.date ? new Date(album.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

  return (
    <div className="min-h-dvh bg-ink">
      <div className="px-5 pt-10 pb-6 text-center">
        <p className="text-mono text-cream/25 text-[9px] tracking-[0.35em] uppercase">Reverie</p>
        <h1 className="text-serif text-cream text-3xl font-normal mt-2">{album.name}</h1>
        {dateStr && <p className="text-sans text-cream/40 text-sm mt-1">{dateStr}</p>}
        <p className="text-mono text-cream/30 text-[11px] mt-3">{album.photos.length} photos</p>
        {album.photos.length > 0 && (
          <button onClick={downloadAll} disabled={!!zip}
            className="mt-5 px-6 py-3 rounded-full bg-cream text-ink text-sans text-xs font-medium tracking-widest uppercase disabled:opacity-60">
            {zip ? `Preparing ${zip.done} / ${zip.total}` : 'Download all'}
          </button>
        )}
      </div>

      {album.photos.length === 0 ? (
        <p className="text-serif text-cream/30 text-xl italic text-center py-16">No photos yet</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1 px-1 pb-10">
          {album.photos.map((p, i) => (
            <button key={p.id} onClick={() => setOpen(i)} className="relative aspect-square overflow-hidden bg-ink-light">
              <img src={p.url} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
              {p.annotationUrl && <img src={p.annotationUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover mix-blend-multiply pointer-events-none" />}
            </button>
          ))}
        </div>
      )}

      {cur && open != null && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col" onClick={() => setOpen(null)}>
          <div className="flex-1 min-h-0 flex items-center justify-center p-3">
            <div className="relative max-w-full max-h-full" onClick={e => e.stopPropagation()}>
              <img src={cur.url} alt="" className="max-w-full max-h-[78dvh] object-contain" />
              {cur.annotationUrl && <img src={cur.annotationUrl} alt="" className="absolute inset-0 w-full h-full object-contain mix-blend-multiply pointer-events-none" />}
            </div>
          </div>
          <div className="flex items-center justify-between px-5 pb-6 text-sans text-xs tracking-widest uppercase text-cream/70" onClick={e => e.stopPropagation()}>
            <button disabled={open === 0} onClick={() => setOpen(open - 1)} className="disabled:opacity-20 px-3 py-2">Prev</button>
            <button onClick={async () => save(await flatten(cur), `photo-${open + 1}.jpg`)} className="px-4 py-2 rounded-full border border-cream/30">Download</button>
            <button disabled={open === album.photos.length - 1} onClick={() => setOpen(open + 1)} className="disabled:opacity-20 px-3 py-2">Next</button>
          </div>
          <button onClick={() => setOpen(null)} className="absolute top-4 right-5 text-cream/70 text-sans text-xs tracking-widest uppercase">Close</button>
        </div>
      )}
    </div>
  )
}
