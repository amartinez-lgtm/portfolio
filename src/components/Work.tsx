import { projects, logs } from '../data/projects'
import { Arrow } from './Nav'

function Drawing({ index }: { index: number }) {
  return <svg className="drawing" viewBox="0 0 160 110" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    {index === 0 ? [0,1,2,3].map(i => <path key={i} transform={`translate(${i*14} 0)`} d="M23 83V34L82 8v49zM23 83l9 5 59-26V13l-9-5m9 5L32 39v49M23 34l9 5" />)
      : index === 1 ? [0,1,2].map(i => <path key={i} transform={`translate(0 ${18*i})`} d="m80 5 61 30-61 30-61-30zM80 5v60M19 35h122"/>)
      : index === 2 ? [0,1,2,3].map(i => <path key={i} transform={`translate(${i*29} ${i*-9})`} d="M13 59 35 48l22 11-22 11zM13 59v30l22 11 22-11V59M35 70v30"/>)
      : Array.from({length: 10}, (_, i) => <ellipse key={i} cx={50+i*7} cy={65-i*2} rx="27" ry="38" />)}
  </svg>
}

export default function Work({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return <section className="dark" id="work"><div className="wrap section">
    <div className="row"><Heading>Selected work<span>.</span></Heading>
      {!full && <a className="textlink" href="/work">View all work <Arrow diagonal /></a>}
    </div>
    <div className="cases">{projects.slice(0, full ? undefined : 4).map((p, i) =>
      <a className="case" key={p.slug} href={'/work/'+p.slug}>
        <Drawing index={i} /><div><small>0{i+1} / {p.sector}</small><h3>{p.title}</h3><p>{p.summary}</p><small>{p.status}</small></div><Arrow diagonal />
      </a>)}</div>
  </div></section>
}

export function Log({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return <section className="wrap section" id="stories">
    <div className="row"><Heading>Build log<span>.</span></Heading>{!full && <a className="textlink" href="/build-log">All notes <Arrow diagonal /></a>}</div>
    {logs.slice(0, full ? undefined : 2).map(post =>
      <a className="entry" key={post.slug} href={'/build-log/'+post.slug}><small>{post.category}</small><h3>{post.title}</h3><Arrow diagonal /></a>)}
  </section>
}
