export const projects = [
  {
    slug: 'estimating', sector: 'Construction', status: 'Delivered · In refinement',
    title: 'Commercial estimating',
    summary: 'I built a custom estimating system for a commercial drywall contractor.',
    problem: 'The contractor needed software that fit how they prepare estimates. The useful starting point was a real estimate and the decisions behind it.',
    progress: 'I delivered the estimating system and I’m refining it. Delivery is where a different set of questions begins. Which steps still feel slow on a busy day? Where does an estimator need room to make a judgment call?',
  },
  {
    slug: 'operations', sector: 'Oil & gas', status: 'Pilot',
    title: 'A consulting firm’s operating system',
    summary: 'I’m piloting a branded workspace for an oil and gas consulting firm.',
    problem: 'How do you give a consulting team a common place to run the business while keeping the way they already work recognizable?',
    progress: 'The branded workspace is in pilot. Staff scheduling is still a concept. Before building a calendar, I want to understand what happens when availability changes and who needs to know.',
  },
  {
    slug: 'manufacturing', sector: 'Manufacturing', status: 'In development',
    title: 'Shop-floor coordination',
    summary: 'I’m connecting department due dates, task views and a 3D machine portal.',
    problem: 'A final due date tells you when a job has to leave the shop. What does that mean for the department working on it today?',
    progress: 'My manufacturing execution work starts with the final deadline and schedules department due dates backward from there. Task views and a 3D machine portal give people different ways to find the work that matters to them.',
  },
  {
    slug: 'life-os', sector: 'Applied AI', status: 'Personal build',
    title: 'Life OS',
    summary: 'A personal command center where AI agents work through a queue and I review the results.',
    problem: 'Delegating a task is easy. Keeping track of what came back, what needs review and what I can actually use is the part I wanted to solve.',
    progress: 'I’m building a task queue for my own work. Agents pick up assignments and produce output. I review that output and decide what to do next. My test is whether the review takes less effort than doing the work myself.',
  },
  {
    slug: 'quality-systems', sector: 'Aerospace', status: 'Professional work',
    title: 'Quality systems',
    summary: 'I’ve built tools for quality records, inspection paperwork and release decisions.',
    problem: 'When a part is waiting for release, the person making the call needs the right records in front of them. Tracking down paperwork can become a job in itself.',
    progress: 'I’ve worked on tools that assemble first article inspection packages and organize quality holds. My priority is making the evidence easy to check while keeping the release decision with the responsible person.',
  },
]

export const logs = [
  {
    slug: 'drawing-parser', category: 'Engineering', title: 'When AI was the wrong tool',
    paragraphs: [
      'I tried using a vision model to read numbered callouts on engineering drawings. The appeal was obvious. Give it the page and ask for the numbers.',
      'It missed callouts. In an inspection workflow, a convincing answer with one missing item still means someone has to check the whole drawing again.',
      'I switched to a parser that uses the geometry of the drawing. That experience changed my first question on an automation project. Are there rules here that I can test directly?',
    ],
  },
  {
    slug: 'ownership', category: 'Stewardship', title: 'Who holds the keys to your software?',
    paragraphs: [
      'Imagine your developer is unreachable on the day you need to add a teammate. Can you sign in? Can you see where the application runs? Could someone else make a change?',
      'That’s why I want the business to own the code and the accounts from the start. A practical handoff includes knowing where the code lives, who controls access and how to get support.',
      'I want to stay involved because I know the system and can help it evolve. The owner should always have a choice.',
    ],
  },
  {
    slug: 'wholesale', category: 'Leva LLC', title: 'What happens when an order can’t go through?',
    paragraphs: [
      'I built a wholesale quote page for a dispenser I make. A retailer can choose a quantity, see the subtotal and send an order request.',
      'The interesting question was what to show if there’s nowhere for the request to go. A confirmation screen would leave a buyer waiting for an answer I’d never know to send.',
      'I added an email handoff with a copyable summary. The page tells the buyer they still need to send the message. That distinction matters to both of us.',
    ],
  },
]
