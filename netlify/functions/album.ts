import type { Handler } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import { getPhotoUrls } from '../lib/storage'

const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)

// GET /api/album?t=<token>  (public; the unguessable token is the key)
// Returns the visible photos of an event for the "here is your album" page.
// Only 'active' photos: hidden, flagged and deleted ones are never shared.
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Method Not Allowed' }
  const t = event.queryStringParameters?.t ?? ''
  if (!/^[a-f0-9]{32}$/.test(t)) return { statusCode: 404, body: 'Not found' }

  const { data: w } = await admin
    .from('weddings')
    .select('id, couple_names, wedding_date, slug')
    .eq('share_token', t)
    .maybeSingle()
  if (!w) return { statusCode: 404, body: 'Not found' }

  const { data: sessions } = await admin
    .from('sessions')
    .select('id, memory_number, output_path, annotation_path')
    .eq('wedding_id', w.id)
    .eq('status', 'active')
    .not('output_path', 'is', null)
    .order('captured_at', { ascending: true })

  const urlMap = await getPhotoUrls(
    (sessions ?? []).flatMap(s => [s.output_path, s.annotation_path].filter(Boolean) as string[]),
    3600,
  )

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify({
      name: w.couple_names,
      date: w.wedding_date,
      slug: w.slug ?? 'album',
      photos: (sessions ?? []).map(s => ({
        id: s.id,
        n: s.memory_number,
        url: s.output_path ? urlMap.get(s.output_path) ?? null : null,
        annotationUrl: s.annotation_path ? urlMap.get(s.annotation_path) ?? null : null,
      })).filter(p => p.url),
    }),
  }
}
