import type { Handler } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'crypto'

const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)

async function verifyAdmin(authHeader: string | undefined) {
  const token = authHeader?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await admin.auth.getUser(token)
  if (!user?.email) return null
  const adminEmails = (process.env.ADMIN_EMAILS ?? '').split(',').map(e => e.trim().toLowerCase())
  return adminEmails.includes(user.email.toLowerCase()) ? user : null
}

// GET  /api/admin/album?id=<event>            -> { token }
// POST /api/admin/album?id=<event> {op:'create'|'revoke'}
//   create: makes (or returns) the private album link token. revoke: kills the link.
export const handler: Handler = async (event) => {
  if (!(await verifyAdmin(event.headers.authorization))) return { statusCode: 401, body: 'Unauthorized' }
  const id = event.queryStringParameters?.id
  if (!id) return { statusCode: 400, body: 'Missing id' }

  const { data: w } = await admin.from('weddings').select('id, share_token').eq('id', id).maybeSingle()
  if (!w) return { statusCode: 404, body: 'Not found' }

  const ok = (token: string | null) => ({
    statusCode: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify({ token }),
  })

  if (event.httpMethod === 'GET') return ok(w.share_token ?? null)

  if (event.httpMethod === 'POST') {
    let op = ''
    try { op = JSON.parse(event.body ?? '{}').op } catch { /* */ }
    if (op === 'create') {
      if (w.share_token) return ok(w.share_token)
      const token = randomBytes(16).toString('hex')
      const { error } = await admin.from('weddings').update({ share_token: token }).eq('id', id)
      if (error) return { statusCode: 500, body: 'Failed' }
      return ok(token)
    }
    if (op === 'revoke') {
      const { error } = await admin.from('weddings').update({ share_token: null }).eq('id', id)
      if (error) return { statusCode: 500, body: 'Failed' }
      return ok(null)
    }
    return { statusCode: 400, body: 'Bad op' }
  }
  return { statusCode: 405, body: 'Method Not Allowed' }
}
