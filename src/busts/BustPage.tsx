import { useEffect, useRef, useState } from 'react'
import ShopHeader from '../store/ShopHeader'
import PortraitHall from './PortraitHall'
import { profile } from '../data/profile'
import './BustPage.css'

export default function BustPage() {
  const [reference, setReference] = useState('Photos')
  const [notes, setNotes] = useState('')
  const [draft, setDraft] = useState('')
  const draftRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (draft) draftRef.current?.focus()
  }, [draft])
  useEffect(() => { if(location.hash === "#commission") document.getElementById("commission")?.scrollIntoView() }, [])
  const message = [
    'Hi Avelino,', '', 'I’d like a quote for a custom portrait bust.',
    'Reference: ' + reference, notes.trim(), '', 'What would you need from me to get started?',
  ].join('\n')

  return <div className="busts">
    <ShopHeader current="busts" />
    <main>
      <PortraitHall />
      <section id="commission" className="commission">
        <div>
          <p className="bust-label">XYZ / Made to order</p>
          <h1>Custom portrait busts</h1>
          <p>I turn photographs or a 3D scan into a printed sculpture. Tell me who you’d like to capture and where the piece will live. I’ll follow up about reference images, size, timing and a quote.</p>
          <a href="/gallery/#grid">Explore the full gallery →</a>
        </div>
        <div>
          <form onChange={() => setDraft('')} onSubmit={event => {
            event.preventDefault()
            setDraft(message)
          }}>
            <label>What do you have to work from?
              <select value={reference} onChange={event => setReference(event.target.value)}>
                <option>Photos</option><option>3D scan</option><option>I need guidance</option>
              </select>
            </label>
            <label>Tell me about the piece
              <textarea rows={3} maxLength={500} placeholder="Who’s it for? Any size or date in mind?" value={notes} onChange={event => setNotes(event.target.value)} />
            </label>
            <p>No photos needed yet. Please use references you have permission to share.</p>
            <button type="submit">Prepare a quote request →</button>
          </form>
          {draft && <div className="bust-draft" role="status" tabIndex={-1} ref={draftRef}>
            <strong>One more step</strong>
            <p>Send this draft to {profile.email} to request a quote. Nothing has been sent or charged.</p>
            <textarea readOnly aria-label="Quote request draft" rows={6} value={draft} onFocus={event => event.target.select()} />
            <a href={`mailto:${profile.email}?subject=Custom%20portrait%20bust&body=${encodeURIComponent(draft)}`}>Open email app →</a>
          </div>}
        </div>
      </section>
    </main>
  </div>
}
