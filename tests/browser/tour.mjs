import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { Campaign, saveKey } from '../../src/campaign.ts'
import { goal } from '../../src/game.ts'

test('play, reload, perform both finales and start an encore', { timeout: 160000 }, async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  await server.listen()
  t.after(() => server.close())
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {})
  t.after(() => browser.close())
  const base = server.resolvedUrls.local[0], page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(base)
  await page.locator('#start-city').click()
  const sky = page.locator('.sky')
  assert.equal(await page.locator('.card:visible').count(),0)
  for (let i=0; i<5; i++) await sky.click()
  await page.getByRole('button', {name:/Click Power/}).click()
  await sky.press('Enter')
  await page.waitForFunction(() => document.querySelector('#money').textContent === '£2')
  await page.reload()
  await page.getByRole('button',{name:'Resume show'}).click()
  assert.equal(await page.locator('#count').innerText(), '6')
  assert.equal(await page.locator('#money').innerText(), '£2')

  // Only seed the long economic buildup; exercise countdown, cues, completion,
  // navigation, saves, and city reset through the same UI as a player.
  for (const city of ['london', 'copenhagen']) {
    const save = await page.evaluate(key => localStorage.getItem(key), saveKey)
    const { campaign } = Campaign.decode(save)
    assert.equal(campaign.city, city)
    Object.assign(campaign.game, { launched: goal, exploded: goal, earned: goal })
    await page.goto('about:blank')
    await page.addInitScript(({key, raw, marker}) => {
      if (location.protocol !== 'http:') return
      if (sessionStorage.getItem(marker)) return
      localStorage.setItem(key, raw); sessionStorage.setItem(marker, '1')
    }, { key: saveKey, raw: campaign.encode(Date.now()), marker: `seed-${city}` })
    await page.goto(base)
    await page.getByRole('button',{name:'Resume show'}).click()
    assert.equal(await page.locator('#special option').count(), 5)
    await page.locator('#fire-special').click()
    assert.equal(await page.locator('#fire-special').isDisabled(), true)
    await page.locator('#finale').click()
    await page.locator('#countdown').waitFor({state:'visible'})
    await page.locator('#victory[open]').waitFor({timeout:60000})
    if (city === 'london') {
      await page.locator('#victory').getByRole('button',{name:'Change city'}).click()
      await page.locator('[data-city="copenhagen"]').click()
      await page.locator('#start-city').click()
    } else await page.getByRole('button',{name:'Replay Copenhagen'}).click()
    assert.equal(await page.locator('#count').innerText(), '0')
  }
  await page.setViewportSize({width:375,height:812})
  await page.getByText('OPERATOR CONSOLE').click()
  assert.equal(await page.locator('#bench-empty').isVisible(),true)
  await page.getByText('OPERATOR CONSOLE').click()
  for (let i=0;i<8;i++) await sky.click()
  await page.getByText('OPERATOR CONSOLE').click()
  await page.getByRole('button',{name:/Bigger Bang/}).waitFor()
  assert.equal(await page.locator('.card:visible').count(),2)
  assert.match(await page.getByRole('button',{name:/Bigger Bang/}).innerText(),/Visual[\s\S]*per manual rocket/i)
  await page.getByRole('button',{name:/Bigger Bang/}).click()
  await page.getByText('OPERATOR CONSOLE').click()
  await sky.press('Enter')
  await page.waitForFunction(() => document.querySelector('#money').textContent === new Intl.NumberFormat('en-GB',{style:'currency',currency:'DKK',maximumFractionDigits:0}).format(2))
  assert.equal(await page.getByRole('button',{name:/Auto Launcher/}).count(),0)
  assert.deepEqual(errors, [])
})
