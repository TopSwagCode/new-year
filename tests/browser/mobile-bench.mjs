import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { Campaign, saveKey } from '../../src/campaign.ts'

test('phone bench groups discoveries, filters purchases and centers upgrade artwork', async t => {
  const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen(); t.after(()=>server.close())
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,locale:'en-GB'})
  const campaign=new Campaign()
  campaign.start('london')
  Object.assign(campaign.game,{launched:4500,exploded:4500,money:4500,earned:4500})
  // Discover with a full purse, then leave just enough money for early purchases.
  campaign.game.tick(.1)
  campaign.game.money=56
  await page.addInitScript(([key,raw])=>localStorage.setItem(key,raw),[saveKey,campaign.encode(Date.now())])
  await page.goto(server.resolvedUrls.local[0])
  await page.getByRole('button',{name:'Resume show'}).click()
  await page.locator('#console summary').tap()
  assert.equal(await page.locator('.bench-group:visible').count(),3)
  const filter=page.getByLabel('Affordable only')
  assert.ok(await page.locator('.card:disabled:visible').count()>0)
  await filter.check()
  assert.equal(await page.locator('.card:disabled:visible').count(),0)
  await page.getByRole('button',{name:/Click Power/}).tap()
  await filter.uncheck()
  for (const [width,height] of [[320,568],[375,568],[430,568],[844,390],[915,412]]) {
    await page.setViewportSize({width,height})
    const geometry=await page.evaluate(()=>{
      const panel=document.querySelector('#console'), aside=document.querySelector('aside').getBoundingClientRect()
      const centers=[...document.querySelectorAll('.card:not([hidden]) .emblem')].map(el=>{
        const a=el.getBoundingClientRect(), b=el.firstElementChild.getBoundingClientRect()
        return Math.max(Math.abs((a.left+a.right-b.left-b.right)/2),Math.abs((a.top+a.bottom-b.top-b.bottom)/2))
      })
      return {centers,width:panel.scrollWidth-panel.clientWidth,margins:[aside.top,aside.left,innerHeight-aside.bottom,innerWidth-aside.right]}
    })
    assert.ok(geometry.centers.every(delta=>delta<1))
    assert.ok(geometry.width<=1)
    assert.ok(geometry.margins.every(m=>m>=6 && m<=10),`${width}: ${JSON.stringify(geometry)}`)
    if (width>700) {
      const group=page.locator('.bench-group:visible').first()
      const [a,b]=await group.locator('.card:visible').evaluateAll(els=>els.slice(0,2).map(el=>el.getBoundingClientRect().toJSON()))
      assert.ok(a.y===b.y && b.x>=a.right,'landscape upgrade cards should share a row')
    }
  }
  await page.locator('#console').evaluate(el=>{el.scrollTop=el.scrollHeight})
  await page.locator('.bench-return').tap()
  assert.equal(await page.locator('.sky').isVisible(),true)
  for (const width of [900,1440,1920]) {
    await page.setViewportSize({width,height:800})
    await page.waitForFunction(()=>document.querySelector('#console').open)
    const bench=await page.locator('aside').boundingBox(), buttons=await page.locator('.hud-actions').boundingBox()
    assert.ok(Math.abs(bench.width-Math.max(240,Math.min(340,width*.23)))<=1)
    const gap=bench.y-buttons.y-buttons.height
    assert.ok(gap>=0 && gap<=16,`Desktop HUD gap: ${gap}px`)
  }
})
