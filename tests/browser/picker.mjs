import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { languages } from '../../src/i18n.ts'
import { Campaign,saveKey } from '../../src/campaign.ts'

test('Pixel-sized picker keeps confirmation on screen on first launch and when travelling',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen();t.after(()=>server.close())
  const browser=await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(()=>browser.close())
  const page=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width:412,height:820}})
  await page.goto(server.resolvedUrls.local[0])
  const bounds=()=>page.evaluate(()=>{
    const picker=document.querySelector('#picker'), cards=document.querySelector('#city-choices')
    const btn=document.querySelector('#start-city').getBoundingClientRect()
    const last=cards.lastElementChild.getBoundingClientRect()
    return {fits:picker.scrollWidth<=picker.clientWidth+1 && picker.scrollHeight<=picker.clientHeight+1,
      inView:btn.bottom<=visualViewport.height && btn.top>=0, lastVisible:last.bottom<=cards.getBoundingClientRect().bottom+1}
  })
  assert.deepEqual(await bounds(),{fits:true,inView:true,lastVisible:true})
  await page.locator('#start-city').tap()
  await page.locator('#settings').tap()
  await page.locator('#switch-city').tap()
  await page.locator('[data-city="paris"]').tap()
  assert.ok(await page.locator('#travel-track').isVisible())
  for (const [width,height] of [[412,760],[915,412],[820,330]]) {
    await page.setViewportSize({width,height})
    const layout=await bounds()
    assert.ok(layout.fits && layout.inView,`${width}x${height}: ${JSON.stringify(layout)}`)
    await page.locator('[data-city="dubai"]').tap()
    await page.locator('[data-city="london"]').tap()
    await page.locator('#start-city').tap({trial:true})
    await page.locator('[data-city="paris"]').tap()
  }
})

test('start any skyline, resume safely, and change language independently of city', { timeout: 90000 }, async t => {
  const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen(); t.after(() => server.close())
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel:process.env.CHROME_CHANNEL } : {})
  t.after(() => browser.close())
  const page = await browser.newPage({locale:'de-DE'})
  page.setDefaultTimeout(5000)
  await page.goto(server.resolvedUrls.local[0])
  assert.equal(await page.locator('#picker-heading').innerText(),'Change city')
  assert.equal(await page.locator('#city-choices button').count(),8)
  const chooseLanguage = async (parent,code) => {
    const trigger = page.locator(`${parent} .language-trigger`)
    await trigger.click()
    assert.equal(await page.locator('#language-options .flag:visible').count(),8)
    await page.locator(`[data-locale="${code}"]`).click()
    assert.equal(await page.locator('#languages').isVisible(),false)
    assert.equal(await trigger.evaluate(el => el === document.activeElement),true)
  }
  await page.locator('#picker .language-trigger').click()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#picker').isVisible(),true)
  await page.setViewportSize({width:375,height:812})
  for (const [code] of languages) {
    await chooseLanguage('#picker',code)
    assert.equal(await page.locator('html').getAttribute('lang'),code)
    assert.equal(await page.locator('html').getAttribute('dir'),code === 'ar-AE' ? 'rtl' : 'ltr')
  }
  await page.setViewportSize({width:1024,height:768})
  const c = new Campaign(); c.start('paris')
  Object.assign(c.game,{launched:250000,exploded:250000,earned:250000})
  Object.assign(c.game.levels,{radius:3}); c.game.money=1000
  await page.evaluate(([key,value]) => localStorage.setItem(key,value),[saveKey,c.encode(Date.now())])
  await page.reload()
  for (const id of ['paris','dubai']) {
    await page.locator(`[data-city="${id}"]`).click()
    await page.locator('#start-city').click()
    await page.waitForFunction(id => document.querySelector('.sky').style.backgroundImage.includes(`/${id}.png`),id)
    assert.equal(await page.locator('.sky').evaluate(async (el,id) => {
      const src = el.style.backgroundImage.match(/url\("(.+)"\)/)[1]
      const img = new Image(); img.src = src; await img.decode()
      return img.naturalWidth > 0 && new URL(src,document.baseURI).pathname.endsWith(`/${id}.png`)
    },id),true)
    if (id === 'paris') {
      await page.locator('.card[data-kind=Visual]').filter({has:page.locator('[data-i18n="Bigger Bang"]')}).click()
      assert.equal(await page.locator('.card:visible [data-i18n="Bigger Bang"]').count(),0)
    }
    await page.reload()
    assert.equal(await page.locator('html').getAttribute('lang'),'ar-AE')
    assert.equal(await page.locator(`[data-city="${id}"]`).getAttribute('aria-pressed'),'true')
  }
  await page.locator('#start-city').click()
  await page.locator('.sky').click()
  await page.locator('#settings').click()
  await chooseLanguage('#options','fr-FR')
  await page.getByRole('button',{name:'Retour au spectacle'}).click()
  assert.equal(await page.locator('#city').innerText(),'Dubaï')
  await page.locator('#settings').click()
  await page.locator('#switch-city').click()
  await page.locator('[data-city="rome"]').click()
  assert.equal(await page.locator('#start-city').isDisabled(),true)
  await page.locator('[data-city="paris"]').click()
  await page.locator('#start-city').click()
  assert.equal(await page.locator('#count').innerText(),new Intl.NumberFormat('fr-FR').format(250000))
  assert.equal(await page.locator('.card:visible [data-i18n="Bigger Bang"]').count(),0)
  await page.reload()
  await page.locator('[data-city="dubai"]').click()
  await page.getByRole('button',{name:'Reprendre le spectacle'}).click()
  assert.equal(await page.locator('#count').innerText(),'1')
  await page.locator('#settings').click()
  await chooseLanguage('#options','auto')
  assert.equal(await page.locator('html').getAttribute('lang'),'en-GB')
})
