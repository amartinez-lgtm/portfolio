import { useEffect, useRef, useState } from 'react'
import type { Reel } from '../data/reels'
import './Showcase.css'

function Monitor({ reel, play, paused }: { reel: Reel; play: () => void; paused: boolean }) {
  const host = useRef<HTMLSpanElement>(null)
  const [ready,setReady] = useState(false)
  useEffect(() => {
    const element = host.current
    if (!element || paused) return
    let cleanup: (() => void) | undefined
    let cancelled = false
    const viewport = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      viewport.disconnect()
      import('./ScreenScene').then(({mountScreen}) => {
        if (!cancelled) cleanup = mountScreen(element,reel.poster,setReady)
      }).catch(() => setReady(false))
    },{rootMargin:'250px'})
    viewport.observe(element)
    return () => {
      cancelled = true
      viewport.disconnect()
      cleanup?.()
      setReady(false)
    }
  }, [reel, paused])
  return <button className="reel-stage" onClick={play} aria-label={'Play '+reel.title}>
    {!ready && <img loading="lazy" src={reel.poster} alt="" />}
    <span ref={host} aria-hidden="true" />
    <span className="reel-play" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3v18l16-9Z" /></svg></span>
  </button>
}

function Player({reel,close}: {reel: Reel; close: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  },[])
  return <dialog className="reel-player" ref={dialog} aria-label={reel.title} onCancel={close}
    onClick={event => { if (event.target === dialog.current) close() }}>
    <div><strong>{reel.title}</strong><button autoFocus aria-label="Close video" onClick={close}>×</button></div>
    {failed ? <p>Video unavailable. <a href={reel.video}>Open the video directly</a></p> :
      <video aria-label={reel.title} controls autoPlay playsInline poster={reel.poster} src={reel.video} onError={() => setFailed(true)}>
        {reel.captions && <track kind="captions" srcLang="en" label="English" src={reel.captions} default />}
      </video>}
  </dialog>
}

export default function Showcase({ reel }: { reel: Reel }) {
  const [playing,setPlaying] = useState(false)
  const play = () => setPlaying(true)
  return <section className="reel" aria-label={reel.title}>
    <Monitor reel={reel} play={play} paused={playing} />
    <button className="reel-watch" onClick={play}>Watch video</button>
    {playing && <Player reel={reel} close={() => setPlaying(false)} />}
  </section>
}
