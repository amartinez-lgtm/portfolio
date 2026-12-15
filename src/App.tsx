import Showcase from './components/Showcase'
import { projectVideos } from './data/reels'
import AuroraBackground from './components/AuroraBackground'
import ChatWidget from './components/ChatWidget'
import { useEffect } from 'react'
import Nav, { Arrow, Brand } from './components/Nav'
import Hero from './components/Hero'
import About from './components/About'
import Work, { Log } from './components/Work'
import Contact from './components/Contact'
import { projects, logs } from './data/projects'
import { profile } from './data/profile'

const path = location.pathname.replace(/\/+$/, '') || '/'

function Approach() {
  return <section className="section wrap">
    <p className="label">How we work</p>
    <h2>Your business. Your software.<br />Your control<span>.</span></h2>
    <p className="intro">I’m co-founding {profile.company} with two partners. We start with the process that slows you down, whether it’s building estimates or pulling together Friday’s report.</p>
    <div className="steps">{[
      ['Understand the work', 'Walk us through a real job. Show us where you wait, retype information or chase an answer.'],
      ['Build around it', 'We build software around your workflow and use AI where it helps. You get to try it with real tasks.'],
      ['Keep ownership', 'You own the code and accounts. You decide who gets access and who can make changes.'],
      ['Stay involved', 'We stay on as stewards to maintain the system and adapt it as your business changes.'],
    ].map(([title, text], i) => <div key={title}><small>0{i+1}</small><h3>{title}</h3><p>{text}</p></div>)}</div>
  </section>
}

function Studio({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return <section id="ventures" className="dark"><div className="wrap section split">
    <div><p className="label">Independent work</p><Heading>Leva LLC<span>.</span></Heading>
      <p className="intro">My independent studio for apps, 3D scanning and digital fabrication.</p>
      {full ? <><img className="product" src="/products/soap-1.jpg" alt="XYZ printed soap dispenser" />
        <a href="/store" className="textlink">Visit the store <Arrow /></a> · <a href="/wholesale/" className="textlink">Wholesale <Arrow /></a></>
      : <a href="/leva" className="textlink">Explore Leva <Arrow /></a>}
    </div>
    <div>{[
      ['Mutual','An NFC and QR social app for bars, paired with 3D-printed tap objects.'],
      ['Lumen','Software for estheticians with separate workspaces for different businesses.'],
      ['XYZ','Everyday objects I design and 3D print.'],
      ['Life OS','A personal workspace for AI tasks and human review.'],
      ['PledgePact','An experiment in accountability and shared commitments.'],
      ['3D scanning','Capturing physical objects and spaces through scanning and photogrammetry.'],
    ].slice(0, full ? undefined : 3).map(([name, description]) => <div className="venture" key={name}><h3>{name}</h3><p>{description}</p></div>)}</div>
  </div></section>
}

function Page() {
  if (path === '/') return <><Hero /><Work /><Approach /><About /><Studio /><Log /></>
  if (path === '/about') return <><About full /><Studio /></>
  if (path === '/work') return <><Work full /><Approach /></>
  if (path === '/build-log') return <Log full />
  if (path === '/leva') return <Studio full />
  const project = projects.find(p => path === '/work/'+p.slug)
  const reel = project && projectVideos[project.slug]
  const post = logs.find(item => path === '/build-log/'+item.slug)
  return <article className="wrap section prose">
    {project ? <>
      <p className="label">{project.sector} / {project.status}</p><h1>{project.title}</h1>
      <p>{project.summary}</p>{reel && <Showcase reel={reel} />}<h3>The problem</h3><p>{project.problem}</p>
      <h3>Where it stands</h3><p>{project.progress}</p>
      <a className="textlink" href="/work">All work <Arrow /></a>
    </> : post ? <>
      <p className="label">Build log / {post.category}</p><h1>{post.title}</h1>
      {post.paragraphs.map(text => <p key={text}>{text}</p>)}
      <a className="textlink" href="/build-log">All notes <Arrow /></a>
    </> : <><h1>Page not found</h1><a href="/">Back to home</a></>}
  </article>
}

export default function App() {
  useEffect(() => {
    if (path !== '/') document.title = document.querySelector('h1')?.textContent + ' — Avelino Martinez'
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  return <>
    <AuroraBackground showGrid={false} showGrain={false} />
    <Nav />
    <main><Page />{path === '/' ? <Contact /> : <div className="wrap end"><a className="action" href="/#contact">Tell me what's eating your time <Arrow diagonal /></a></div>}</main>
    <footer className="wrap bar"><Brand /><div>
      <a href="/leva">Leva LLC</a><a href="/store/">Store</a><a href="/busts/">Custom Busts</a><a href="/wholesale/">Wholesale</a><a href="/gallery/">Gallery</a>
      <a href={profile.linkedin}>LinkedIn</a><a href={profile.github}>GitHub</a>
    </div></footer>
    <ChatWidget docked />
  </>
}
