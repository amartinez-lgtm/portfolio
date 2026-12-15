import { profile } from '../data/profile'
import { Arrow } from './Nav'

export default function About({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return <section id="about" className="wrap section split">
    <div><p className="label">My story</p><Heading>I started on the floor.</Heading></div>
    <div className="prose">
      <p>Over roughly ten years at Final Frontier Manufacturing, I worked my way from the shop floor to {full ? profile.title : 'leading quality'}. I learned how a missed detail in one department can cost someone else an afternoon.</p>
      <p>I started writing software because I kept asking the same questions. Why are we typing this twice? Why does finding the record take longer than checking it?</p>
      {full ? <>
        <p>I built tools for inspection paperwork, quality holds and shop scheduling. Working alongside the people using those tools taught me to ask what happens on a bad day, when a job changes or a record is missing.</p>
        <p>Today I’m co-founding {profile.company} with two partners. We build custom software and AI systems for small and mid-sized businesses. I still start by asking someone to walk me through the work.</p>
        <a className="textlink" href="/leva">Explore my independent work at Leva LLC <Arrow /></a>
      </> : <a className="textlink" href="/about">More about my journey <Arrow /></a>}
    </div>
  </section>
}
