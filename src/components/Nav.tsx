import { useState } from 'react'

export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d={diagonal ? 'M5 19 19 5M6 5h13v13' : 'M2 12h19m-8-8 8 8-8 8'} />
  </svg>
}

export function Brand() {
  return <a className="brand" href="/">
    <svg viewBox="0 0 65 35" width="54" fill="currentColor" aria-hidden="true">
      <path d="M0 33 16 2h9L10 33zm15 0L30 2h9l5 15 9-15h9l3 31h-9l-1.6-17-10 17h-5l-5.5-17L25 33z"/>
    </svg>Avelino Martinez
  </a>
}


export default function Nav() {
  const [open, toggle] = useState(false)
  return <header onKeyDown={event => { if (event.key === 'Escape') toggle(false) }}>
    <div className="wrap bar">
      <Brand />
      <button className="menu" aria-expanded={open} aria-controls="links" onClick={() => toggle(!open)}>{open ? 'Close ×' : 'Menu ☰'}</button>
      <nav id="links" className={open ? 'open' : ''} onClick={() => toggle(false)}>
        {['Work', 'About', 'Build Log'].map(label => {
          const href = '/' + label.toLowerCase().replace(' ', '-')
          return <a key={label} aria-current={location.pathname.startsWith(href) ? 'page' : undefined} href={href}>{label}</a>
        })}
        <div className="shop-links">
          <a href="/store/">Store</a>
          <a href="/busts/">Custom Busts</a>
          <a href="/gallery/">Gallery</a>
        </div>
        <a className="header-contact" href="/#contact">Get in touch <Arrow diagonal /></a>
      </nav>
    </div>
  </header>
}
