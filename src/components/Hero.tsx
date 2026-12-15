import { profile } from '../data/profile'
import { Arrow } from './Nav'

export default function Hero() {
  return <section className="hero wrap">
    <div>
      <p className="label">Custom software &amp; applied AI</p>
      <h1>What would<br />you do with<br />your <em>time back?</em></h1>
      <p className="intro">I spent a decade in manufacturing. Now I build custom systems for small and mid-sized businesses. You own the code and accounts. My team stays on to support you.</p>
      <a className="action" href="#contact">Tell me what's eating your time <Arrow diagonal /></a>
    </div>
    <figure>
      <img src="/avatar_jpg.jpeg" width="1406" height="1874" alt="Avelino Martinez" />
      <figcaption><strong>Avelino Martinez</strong><span>{profile.title} · Co-founder, {profile.company}</span></figcaption>
      <div className="satellites" aria-hidden="true"><i /><i /><i /></div>
    </figure>
  </section>
}
