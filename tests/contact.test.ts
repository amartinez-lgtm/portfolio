import { test } from 'node:test'
import assert from 'node:assert/strict'
import { onRequestPost } from '../functions/api/contact.ts'

const origin = 'https://example.com'
const form = { name: 'Test', email: 'test@example.org', problem: 'Manual reports' }

function submit(fields = {}, env = {}, source = origin) {
  return onRequestPost({
    request: new Request(origin+'/api/contact', {
      method: 'POST', headers: { origin: source, 'content-type': 'application/json' },
      body: JSON.stringify({ ...form, ...fields }),
    }), env,
  })
}

test('rejects invalid or automated inquiries before sending', async () => {
  assert.equal((await submit({}, {}, 'https://other.example')).status, 403)
  for (const invalid of [{ name: ' ' }, { email: 'bad' }, { website: 'spam' }, { problem: '' }]) {
    assert.equal((await submit(invalid)).status, 400)
  }
})

test('contact requires configured delivery and provider acceptance', async t => {
  assert.equal((await submit()).status, 503)
  const env = { RESEND_FROM: 'sender@example.com', CONTACT_NOTIFY_EMAIL: 'owner@example.com', RESEND_API_KEY: 'test' }
  const provider = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 502 }))
  assert.equal((await submit({}, env)).status, 502)
  provider.mock.mockImplementation(async (_url: string, init: RequestInit) => {
    const payload = JSON.parse(String(init.body))
    assert.deepEqual(payload.to, [env.CONTACT_NOTIFY_EMAIL])
    assert.equal(payload.reply_to, form.email)
    return Response.json({ id: 'test' })
  })
  assert.deepEqual(await (await submit({ to: 'other@example.org' }, env)).json(), { sent: true })
})
