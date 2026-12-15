import { profile } from '../../src/data/profile'
interface Env {
  ANTHROPIC_API_KEY: string
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface RequestContext {
  request: Request
  env: Env
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const SYSTEM_PROMPT = `You are the portfolio AI assistant. Refer to Avelino Martinez in third person.
He worked his way from the manufacturing floor to ${profile.title} at Final Frontier Manufacturing.
He is co-founding ${profile.company} with two partners to build custom software and AI tools
for small and mid-sized businesses. Clients own their code and accounts and the team stays involved.
His work includes estimating software and manufacturing tools. Leva LLC is his independent studio for
apps, 3D printing and scanning. Refer visitors to /work, /leva or /#contact and ${profile.email}.
Use only these facts. Never offer commitments, pricing, customer details or performance claims.`

export async function onRequestPost({ request, env }: RequestContext): Promise<Response> {
  try {
    const body = (await request.json()) as { messages: Message[] }
    const { messages } = body

    if (!env.ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: 'API key not configured' }), {
        status: 500,
        headers: { ...CORS, 'content-type': 'application/json' },
      })
    }

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        stream: true,
        system: SYSTEM_PROMPT,
        messages,
      }),
    })

    if (!upstream.ok) {
      const err = await upstream.text()
      return new Response(JSON.stringify({ error: err }), {
        status: upstream.status,
        headers: { ...CORS, 'content-type': 'application/json' },
      })
    }

    return new Response(upstream.body, {
      headers: {
        ...CORS,
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        'x-accel-buffering': 'no',
      },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS, 'content-type': 'application/json' },
    })
  }
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { headers: CORS })
}
