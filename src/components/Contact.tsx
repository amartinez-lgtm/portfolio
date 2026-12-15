import { useState, type FormEvent } from 'react'
import { profile } from '../data/profile'
import { Arrow } from './Nav'

export default function Contact() {
  const [status, setStatus] = useState<'idle'|'sending'|'sent'|'fallback'>('idle')
  const [draft, setDraft] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setStatus('sending')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields), signal: AbortSignal.timeout(15000),
      })
      if (response.ok && (await response.json()).sent === true) {
        setStatus('sent')
        return
      }
    } catch { /* Keep the original fields available for email. */ }
    setDraft(encodeURIComponent([fields.name, fields.email, fields.business, fields.problem, fields.today].join('\n')))
    setStatus('fallback')
  }
  return <section id="contact" className="dark"><div className="wrap section split">
    <div><p className="label">Get in touch</p><h2>Tell me what's eating your time<span>.</span></h2>
      <p className="intro">No technical brief needed. Just tell me what your team does manually and where you get stuck.</p>
      <a className="textlink" href={'mailto:'+profile.email}>{profile.email} <Arrow diagonal /></a>
    </div>
    {status === 'sent' ? <h3 role="status">Thanks for reaching out. Your message was sent.</h3> :
      <form onSubmit={submit} onChange={() => setStatus('idle')}>
        <fieldset disabled={status === 'sending'}>
          <label>Your name<input name="name" required maxLength={100} autoComplete="name" pattern=".*\S.*" /></label>
          <label>Email address<input name="email" required type="email" maxLength={254} autoComplete="email" /></label>
          <label>Business name (optional)<input name="business" maxLength={140} autoComplete="organization" /></label>
          <label hidden>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <label>What's eating your time?<textarea name="problem" required maxLength={1500} rows={3} /></label>
          <label>How are you handling it today? (optional)<textarea name="today" maxLength={1000} rows={2} /></label>
          <p>Please leave out confidential or sensitive information.</p>
          <button className="action">{status === 'sending' ? 'Sending…' : 'Send my message'} <Arrow /></button>
        </fieldset>
        {status === 'fallback' && <p role="alert">Delivery couldn’t be confirmed. <a className="textlink" href={`mailto:${profile.email}?subject=Workflow%20inquiry&body=${draft}`}>Open your email app</a> and send the draft directly.</p>}
      </form>}
  </div></section>
}
