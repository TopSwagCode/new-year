import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { Campaign,saveKey } from '../../src/campaign.ts'

test('Settings and Highscores have separate, aligned menus', async t => {
  const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen(); t.after(() => server.close())
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(() => browser.close())
  const page = await browser.newPage({locale:'da-DK'})
  const c = new Campaign(); c.start('london')
  c.records.london = {shows:1,bestSeconds:1619,clicks:1427,earned:1818515,peakRate:4286.5}
  await page.addInitScript(([key,raw]) => localStorage.setItem(key,raw),[saveKey,c.encode(Date.now())])
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#start-city').click()
  for (const width of [375,1280]) {
    await page.setViewportSize({width,height:800})
    await page.locator('#settings').click()
    assert.equal(await page.locator('#options #records').count(),0)
    const a = await page.locator('#switch-city').boundingBox(), b = await page.locator('#options .language-trigger').boundingBox()
    assert.ok(a.y === b.y && a.height === b.height && Math.abs(a.width-b.width)<1)
    const m = await page.locator('#music').boundingBox(), e = await page.locator('#effects').boundingBox()
    assert.equal(m.x,e.x); assert.equal(m.width,e.width)
    await page.keyboard.press('Escape')
    await page.getByRole('button',{name:'Rekorder',exact:true}).click()
    assert.equal(await page.locator('#records li').count(),1)
    assert.match(await page.locator('#records').innerText(),/London[\s\S]*26:59/)
    await page.locator('#scores form button').click()
    assert.equal(await page.locator('#highscores').evaluate(el=>el===document.activeElement),true)
  }
})
