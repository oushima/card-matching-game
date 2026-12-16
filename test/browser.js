import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const sizes = [
  [390, 844, 'nl'],
  [820, 1180, 'ja'],
  [1280, 720, 'en-US'],
]
const games = [
  ['trio', 9, 60],
  ['kwartet', 16, 80],
  ['klassiek', 52, 260],
]

async function audit(page) {
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run()
    return violations.map(({ id, nodes }) => [id, nodes[0].target, nodes[0].failureSummary])
  })
  assert.deepEqual(issues, [])
}

async function checkTurns(page, cards) {
  const ranks = await cards.locator('.rank').allTextContents()
  const first = 0
  const second = ranks.indexOf(ranks[first], 1)
  const other = ranks.findIndex((rank) => rank !== ranks[first])
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 500))
  const face = cards.nth(first).locator('.face')
  assert.equal(await face.isVisible(), false)
  await cards.nth(first).focus()
  await page.keyboard.press('Enter')
  assert.equal(await face.isVisible(), true)
  assert.equal(await page.locator('.card:not(.open) .face:visible').count(), 0)
  await cards.nth(other).click()
  await cards.nth(second).click()
  assert.equal(await page.locator('.open').count(), 2)
  await page.click('#restart')
  await page.click('[value="restart"]')
  await page.locator('.open').first().waitFor({ state: 'detached' })
  await cards.nth(first).click()
  await page.clock.runFor(1100)
  assert.equal(await face.isVisible(), true)
  await page.click('#demo')
  await page.clock.runFor(1550)
  assert.equal(await page.locator('.open').count(), 3)
  await page.click('#demo')
  await page.clock.runFor(1100)
  assert.equal(await page.locator('.open').count(), 1)
  assert.equal(await face.isVisible(), true)
  await page.click('#restart')
  await page.keyboard.press('Escape')
  await page.clock.resume()
  for (const [locale, name] of [
    ['ja', 'カルテット'],
    ['en-US', 'Quartet'],
    ['nl', 'Kwartet'],
  ]) {
    await page.selectOption('#language', locale)
    assert.equal(await page.textContent('#title'), name)
    assert.deepEqual(await cards.locator('.rank').allTextContents(), ranks)
    assert.equal(await face.isVisible(), true)
  }
  await page.click('#demo')
  await page.clock.runFor(9000)
  assert.equal(await page.locator('.open').count(), 1)
  assert.equal(await page.textContent('#points'), '0 punten')
  assert.equal(await face.isVisible(), true)
}

async function complete(page, expected) {
  await page.locator('.card').evaluateAll((buttons) => {
    const rank = (button) => button.querySelector('.rank').textContent
    const target = buttons.find((button) => button.classList.contains('open'))
    const key = (button) => (target && rank(button) === rank(target) ? '' : rank(button))
    buttons.sort((a, b) => key(a).localeCompare(key(b)))
    for (const button of buttons) button.click()
  })
  assert.equal(await page.textContent('#percent'), '100%')
  await page.clock.runFor(900)
  assert.equal(await page.locator('#finish').isVisible(), true)
  assert.match(await page.textContent('#total'), new RegExp(`${expected}( punten| points|点)`))
}

async function checkLanguagePreference(page, locale) {
  const manual = { nl: 'ja', ja: 'en-US', 'en-US': 'nl' }[locale]
  await page.selectOption('#language', manual)
  await page.reload()
  assert.equal(await page.inputValue('#language'), manual)
  assert.equal(await page.getAttribute('html', 'lang'), manual)

  const visit = await page
    .context()
    .browser()
    .newPage({
      locale,
      storageState: await page.context().storageState(),
      ignoreHTTPSErrors: new URL(page.url()).hostname === 'localhost',
    })
  try {
    await visit.goto(page.url())
    assert.equal(await visit.inputValue('#language'), manual)
    assert.equal(await visit.getAttribute('html', 'lang'), manual)
  } finally {
    await visit.close()
  }

  await page.selectOption('#language', 'auto')
  assert.equal(await page.getAttribute('html', 'lang'), locale)
  await page.reload()
  assert.equal(await page.inputValue('#language'), 'auto')
  assert.equal(await page.getAttribute('html', 'lang'), locale)
}

async function checkHeader(page) {
  const viewport = page.viewportSize()
  for (const width of [320, 375, 401, 461, 621, 721]) {
    await page.setViewportSize({ width, height: viewport.height })
    const brand = await page.locator('.brand').boundingBox()
    const tools = await page.locator('.tools').boundingBox()
    assert.ok(brand.x + brand.width + 8 <= tools.x, `Header crowded at ${width}px`)
    assert.ok(tools.x + tools.width <= width, `Controls clipped at ${width}px`)
  }
  await page.setViewportSize(viewport)
}

async function checkSize(browser, base, width, height, locale) {
  const page = await browser.newPage({
    locale,
    viewport: { width, height },
    reducedMotion: 'reduce',
    ignoreHTTPSErrors: new URL(base).hostname === 'localhost',
  })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  try {
    await page.goto(new URL('templates/index.html', base).href, { waitUntil: 'commit' })
    await page.waitForURL(base, { waitUntil: 'load' })
    assert.equal(await page.title(), 'Card Match')
    assert.equal((await page.innerText('.brand')).trim(), 'Card Match')
    assert.equal(await page.inputValue('#language'), 'auto')
    assert.equal(await page.getAttribute('html', 'lang'), locale)
    const automatic = { nl: 'Automatisch', 'en-US': 'Automatic', ja: '自動' }
    assert.equal(await page.textContent('#language option:checked'), automatic[locale])
    await page.addScriptTag({ path: axe })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.fonts.check('850 32px Fraunces')))
    assert.equal(await page.locator('link[rel="preload"][as="font"]').count(), 0)
    assert.equal(await page.locator('.deck').count(), 3)
    await checkHeader(page)
    const detailed = width === 390
    if (detailed) {
      await audit(page)
      await page.click('#help')
      await audit(page)
      await page.click('#rules button')
      await page.click('#sound')
      assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true')
      await page.click('#sound')
    }
    await page.clock.install()
    for (const [key, count, points] of games) {
      await page.click(`[href="#${key}"]`)
      const cards = page.locator('.card')
      await page.locator('#table').waitFor()
      assert.equal(await cards.count(), count)
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      const bounds = await cards.first().boundingBox()
      assert.ok(bounds.width >= 44, `${key}: ${bounds.width}px at ${width}px`)
      const action = await page.locator('#demo').boundingBox()
      assert.ok(
        action.y + action.height <= height,
        `${key}: controls outside ${width} × ${height}`,
      )
      if (detailed && key === 'kwartet') {
        await checkTurns(page, cards)
        await audit(page)
      }
      await complete(page, points)
      if (detailed && key === 'trio') await audit(page)
      await page.click('#again')
      assert.match(await page.textContent('#points'), /^0( punten| points|点)$/)
      assert.equal(await page.locator('.open').count(), 0)
      await page.click('.back')
      await page.locator('#home').waitFor()
    }
    await checkLanguagePreference(page, locale)
    assert.deepEqual(errors, [])
    process.stdout.write(`${browser.browserType().name()} ${width} × ${height} passed\n`)
  } finally {
    await page.close()
  }
}

const server = process.env.GAME_URL
  ? null
  : await preview({ base: '/card-matching-game/', preview: { host: 'localhost', port: 0 } })

// KEEP: without a final slash, the template URL resolves outside the Pages project (404).
const url = new URL(process.env.GAME_URL ?? server.resolvedUrls.local[0])
if (!url.pathname.endsWith('/')) url.pathname += '/'
try {
  for (const engine of [chromium, webkit, firefox]) {
    const browser = await engine.launch()
    try {
      for (const size of sizes) await checkSize(browser, url.href, ...size)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.close()
}
