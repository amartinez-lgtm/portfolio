import { profile } from '../../src/data/profile.ts'

interface Env {
  RESEND_API_KEY?: string
  RESEND_FROM?: string
  CONTACT_NOTIFY_EMAIL?: string
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const fail = (status: number) => Response.json({ sent: false }, { status })
  if (request.headers.get('origin') !== new URL(request.url).origin ||
      !request.headers.get('content-type')?.startsWith('application/json')) return fail(403)
  if (Number(request.headers.get('content-length')) > 20000) return fail(413)
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400)
  const fields = body as Record<string, unknown>
  const read = (key: string) => typeof fields[key] === 'string' ? fields[key].trim() : ''
  const [name, email, business, problem, today] = ['name','email','business','problem','today'].map(read)
  if (fields.website || !name || !problem || name.length > 100 || email.length > 254 ||
      !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email) ||
      business.length > 140 || problem.length > 1500 || today.length > 1000) return fail(400)
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return fail(503)
  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer '+env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.RESEND_FROM, to: [env.CONTACT_NOTIFY_EMAIL || profile.email],
        reply_to: email, subject: 'Portfolio workflow inquiry',
        text: [name, email, business, '', problem, '', today].join('\n'),
      }),
    })
    return result.ok ? Response.json({ sent: true }) : fail(502)
  } catch { return fail(502) }
}
