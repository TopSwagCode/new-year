import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { Campaign,saveKey } from '../../src/campaign.ts'

test('lazy city artwork, track continuity, looping and London fallback',async t => {
  const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen(); t.after(() => server.close())
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(() => browser.close())
  const page = await browser.newPage(); page.setDefaultTimeout(7000)
  const c = new Campaign(); c.start('paris')
  Object.assign(c.game,{launched:750000,exploded:750000,earned:750000})
  await page.addInitScript(([key,raw]) => localStorage.setItem(key,raw),[saveKey,c.encode(Date.now())])
  const requests = []
  page.on('request',r => { const path = new URL(r.url()).pathname; if (/\.(png|mp3)$/.test(path)) requests.push(path.split('/').pop()) })
  await page.goto(server.resolvedUrls.local[0])
  const skyline = id => page.waitForFunction(id => document.querySelector('.sky').style.backgroundImage.includes(`/${id}.png`),id)
  const playing = id => page.waitForFunction(id => {
    const a = document.querySelector('audio'); return a.currentSrc.includes(`/${id}.mp3`) && !a.paused && a.currentTime > 0
  },id)
  const settings = () => page.getByRole('button',{name:'Settings',exact:true}).click()
  const travel = async (id,mode) => {
    await settings(); await page.locator('#switch-city').click(); await page.locator(`[data-city="${id}"]`).click()
    if (mode) await page.locator('#travel-track').selectOption(mode)
    await page.locator('#start-city').click()
  }
  await skyline('london')
  await page.locator('[data-city="rio"]').click()
  assert.deepEqual([...new Set(requests)],['london.png'])
  await page.locator('[data-city="paris"]').click(); await page.locator('#start-city').click()
  await playing('paris'); await skyline('paris')
  await page.locator('audio').evaluate(a => {a.currentTime=12})
  await travel('rio','keep'); await skyline('rio')
  assert.ok(await page.locator('audio').evaluate(a => a.currentTime >= 12 && a.currentSrc.includes('paris.mp3')))
  assert.ok(!requests.includes('rio.mp3'))
  await settings(); await page.locator('#track-select').selectOption('rio'); await playing('rio')
  await page.locator('audio').evaluate(a => {a.currentTime=a.duration-.2})
  await page.waitForFunction(() => {const a=document.querySelector('audio');return !a.paused && a.currentTime < 2})
  await page.locator('#options form button').click()
  await page.route(url => url.pathname.endsWith('/dubai.png'),route => route.request().resourceType() === 'image' ? route.abort() : route.continue())
  await travel('dubai','city'); await playing('london'); await skyline('london')
  assert.equal(await page.locator('#city').innerText(),'Dubai')
  assert.ok(!requests.includes('dubai.mp3'))
  await settings()
  assert.equal(await page.locator('#track-select option[value="paris"]').textContent(),'Paris · France')
  await page.locator('#track-select').selectOption('shuffle')
  let previous = 'london', heard = new Set()
  const length = await page.locator('#track-select option').count()-1
  for (let i=0;i<=length;i++) {
    await page.waitForFunction(last => {
      const a = document.querySelector('audio')
      return !a.paused && !a.loop && a.currentTime>0 && Number.isFinite(a.duration) && !a.currentSrc.includes(`/${last}.mp3`)
    },previous)
    previous = await page.locator('audio').evaluate(a => new URL(a.currentSrc).pathname.split('/').pop().replace('.mp3',''))
    if (i < length) {
      assert.ok(!heard.has(previous)); heard.add(previous)
      await page.locator('audio').evaluate(a => {a.currentTime=a.duration-.15})
    }
  }
  assert.equal(await page.locator('#track-select').inputValue(),'shuffle')
  assert.equal(Campaign.decode(await page.evaluate(key=>localStorage.getItem(key),saveKey)).campaign.track,'shuffle')
  await page.locator('#switch-city').click()
  await page.locator('[data-city="paris"]').click()
  const menu = page.locator('#travel-track')
  assert.equal(await menu.inputValue(),'shuffle')
  await menu.click()
  await page.keyboard.press('Escape')
  assert.equal(await menu.inputValue(),'shuffle')
  await page.locator('#start-city').click()
  await playing(previous)
  await settings()
  assert.equal(await page.locator('#track-select').inputValue(),'shuffle')
  await page.locator('#track-select').selectOption('paris'); await playing('paris')
  assert.equal(await page.locator('audio').evaluate(a=>a.loop),true)
})
