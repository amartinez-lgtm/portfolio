import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage({ baseURL: 'http://127.0.0.1:4182' })
  page.setDefaultTimeout(10000)
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    if (width === 390) await page.getByRole('button', {name:/Menu/}).click()
    assert.equal(await page.locator('.reel').count(), 0)
    const nav = page.locator('header nav')
    for (const name of ['Store', 'Gallery', 'Custom Busts']) {
      assert.ok(await nav.getByRole('link', {name}).isVisible())
    }
    await nav.getByRole('link', {name:'Custom Busts'}).click()
    await page.waitForURL('**/busts/')
    const hall = page.locator('.hall')
    await hall.getByText(/Drag to rotate/).waitFor({timeout:30000})
    assert.equal(await hall.locator('.hall-caption strong').innerText(), 'Papá')
    await hall.getByRole('button', { name:'Next portrait' }).click()
    await hall.getByText(/Drag to rotate/).waitFor({timeout:30000})
    assert.equal(await hall.locator('.hall-caption strong').innerText(), 'Nana')
    for (const view of ['Detail', 'Portrait', 'Hall']) {
      const control = hall.getByRole('button', { name:view, exact:true })
      await control.click()
      assert.equal(await control.getAttribute('aria-pressed'), 'true')
    }
    await hall.locator('canvas').press('ArrowLeft')
    assert.equal(await hall.locator('.hall-caption strong').innerText(), 'Papá')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await page.getByRole('navigation', {name:'Shop'}).getByRole('link').count(), 4)
    await page.getByRole('combobox').selectOption({label:'3D scan'})
    await page.getByLabel('Tell me about the piece').fill('Gift & display')
    await page.getByRole('button', {name:/Prepare a quote/}).click()
    const draft = new URL(await page.getByRole('link', {name:/Open email app/}).getAttribute('href'))
    assert.equal(draft.protocol, 'mailto:')
    assert.match(draft.searchParams.get('body'), /3D scan\nGift & display/)
    await page.getByLabel('Tell me about the piece').fill('Changed')
    assert.equal(await page.getByRole('status').count(), 0)
    for (const path of ['/', '/work', '/work/estimating', '/about', '/build-log', '/build-log/ownership', '/leva', '/wholesale/']) {
      await page.goto(path)
      const heading = await page.locator('h1').innerText()
      assert.doesNotMatch(heading, /not found|no wholesale/i)
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, path)
      console.log(width, path, heading.replaceAll('\n', ' '))
    }
  }
  await page.getByRole('link', {name:/Soap Dispenser/}).click()
  await page.waitForURL('**/wholesale/soap-dispenser')
  await page.goto('/')
  await page.getByRole('link', {name:/Tell me what/}).click()
  await page.waitForURL('**/#contact')
  await page.getByLabel('Your name').fill('Test')
  await page.getByLabel('Email address').fill('test@example.com')
  await page.getByLabel("What's eating your time?").fill('Manual reports')
  const send = page.getByRole('button', {name:'Send my message'})
  // Never send an inquiry to a live provider.
  await page.route('**/api/contact', route => route.fulfill({status:503}), {times:1})
  await send.click()
  assert.match(await page.getByRole('alert').locator('a').getAttribute('href'), /Manual%20reports/)
  await page.route('**/api/contact', route => route.fulfill({json:{sent:true}}))
  await send.click()
  await page.getByRole('status').waitFor()
  console.log('Contact fallback and confirmed delivery states passed')
} finally {
  await browser.close()
}
