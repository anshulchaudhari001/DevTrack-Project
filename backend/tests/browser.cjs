const { chromium } = require('playwright-core')
const { createRequire } = require('node:module')
const load = createRequire(process.cwd() + '/package.json')
const mongoose = load('mongoose')
const { MongoMemoryServer } = load('mongodb-memory-server-core')
const app = load('./backend/server.js')
const assert = require('node:assert/strict')
;(async () => {
  let browser, server, db, page
  try {
    db = await MongoMemoryServer.create({
      binary: { version: process.env.MONGOMS_VERSION || '8.0.12' },
    })
    await mongoose.connect(db.getUri())
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
    server = app.listen(0, '127.0.0.1')
    await new Promise((r) => server.once('listening', r))
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    page = await browser.newPage({
      viewport: { width: 1420, height: 980 },
      reducedMotion: 'no-preference',
    })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log('CONSOLE', msg.text().slice(0, 200))
    })
    const go = (p) => page.goto('http://127.0.0.1:' + server.address().port + p)
    const button = (name) => page.getByRole('button', { name, exact: true })
    await go('/')
    await page.getByText('Try a private demo', { exact: true }).click()
    await page.waitForURL('**/login')
    await button('Try a private demo').click()
    await page.getByText('Total Tasks', { exact: true }).waitFor()
    await page.waitForTimeout(1600)
    if (process.env.UPDATE_SCREENSHOTS) await page.screenshot({ path: 'docs/dashboard.png' })
    console.log('Dashboard ready')
    await page.getByRole('link', { name: 'Tasks', exact: true }).click()
    await page.waitForURL('**/dashboard/tasks')
    await button('New Task').click()
    await page.getByPlaceholder('Enter task title').fill('Publish guide')
    await page.locator('input[type=url]').fill('https://github.com/sample/docs/pull/42')
    await button('Create Task').click()
    await page.getByText('Publish guide', { exact: true }).waitFor()
    await page.getByRole('link', { name: 'Timer', exact: true }).click()
    await page.waitForURL('**/dashboard/timer')
    const task = page.getByLabel('Link timer to task')
    await task.selectOption({ label: 'Publish guide' })
    await button('Start Timer').click()
    await button('Stop Timer').waitFor()
    await page.reload()
    await button('Stop Timer').waitFor()
    await page.waitForTimeout(1300)
    await button('Stop Timer').click()
    await button('Start Timer').waitFor()
    await page.getByRole('link', { name: 'Tasks', exact: true }).click()
    await page.waitForURL('**/dashboard/tasks')
    await button('Complete Publish guide').click()
    await page.locator('h3.line-through').filter({ hasText: 'Publish guide' }).waitFor()
    console.log('Task and timer passed')
    await page.getByRole('link', { name: 'Analytics', exact: true }).click()
    await page.waitForURL('**/dashboard/analytics')
    await button('Download Markdown').waitFor()
    await page.getByText('GitHub ↗', { exact: true }).waitFor()
    const downloading = page.waitForEvent('download')
    await button('Download Markdown').click()
    const download = await downloading
    assert.match(
      require('fs').readFileSync(await download.path(), 'utf8'),
      /sample\/docs\/pull\/42/
    )
    await page.waitForTimeout(1500)
    if (process.env.UPDATE_SCREENSHOTS) await page.screenshot({ path: 'docs/analytics.png' })
    console.log('Report passed')
    await page.setViewportSize({ width: 390, height: 844 })
    for (const route of ['', 'analytics', 'tasks', 'timer', 'profile', 'github']) {
      await go(route ? '/dashboard/' + route : '/dashboard')
      await page.waitForTimeout(900)
      const main = page.locator('main')
      await main.waitFor()
      assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth-el.clientWidth),0,'body '+route)
      assert.equal(await main.evaluate((el) => el.scrollWidth - el.clientWidth), 0, route)
      console.log(route, 'mobile passed')
    }
    await button('Toggle color theme').click()
    await button('Account menu').click()
    await button('Sign out').click()
    await page.waitForURL('**/login')
    await go('/dashboard')
    await page.waitForURL('**/login')
    assert.deepEqual(errors, [])
  } catch (e) {
    console.error(e.message)
    if (page) console.log((await page.locator('body').innerText()).slice(0, 400))
    process.exitCode = 1
  } finally {
    await browser?.close()
    server?.close()
    await mongoose.disconnect()
    await db?.stop()
  }
})()
