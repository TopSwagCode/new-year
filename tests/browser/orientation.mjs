import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { Campaign, saveKey } from '../../src/campaign.ts'
import { goal } from '../../src/game.ts'

test('portrait guidance is optional and short landscape keeps the sky and controls reachable', async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen();t.after(()=>server.close())
  const browser=await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(()=>browser.close())
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:667}})
  const c=new Campaign();c.start('london')
  Object.assign(c.game,{launched:goal,exploded:goal,earned:goal})
  await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[saveKey,c.encode(Date.now())])
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#start-city').tap()
  const tip=page.locator('.rotate-tip')
  assert.equal(await tip.isVisible(),true)
  const animation=()=>tip.locator('svg').evaluate(el=>getComputedStyle(el).animationName)
  assert.equal(await animation(),'turn-phone')
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await animation(),'none')
  for (const [width,height] of [[480,270],[568,320],[844,390]]) {
    await page.setViewportSize({width,height})
    assert.equal(await tip.isVisible(),false)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1))
    for (const selector of ['#settings','#highscores','#fire-special','#special','#finale','#console summary']) {
      const control=page.locator(selector), b=await control.boundingBox()
      assert.ok(b && b.y>=0 && b.y+b.height<=height+1 && b.x>=0 && b.x+b.width<=width+1,`${selector} at ${width}×${height}: ${JSON.stringify(b)}`)
      await control.tap({trial:true,timeout:3000})
    }
    assert.ok(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.sky')))
    await page.locator('#settings').tap()
    await page.getByRole('button',{name:'Back to show'}).tap()
    await page.locator('#console summary').tap()
    await page.locator('#console summary').tap()
  }
})
