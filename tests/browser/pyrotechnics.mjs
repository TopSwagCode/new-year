import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('canvas launches distinguish simultaneous volleys, staggered volleys and aerial relay stages', async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
  await server.listen();t.after(()=>server.close())
  const browser=await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {})
  t.after(()=>browser.close())
  const page=await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  const result=await page.evaluate(async()=>{
    const {createSky}=await import('/src/sky.ts')
    const canvas=document.createElement('canvas')
    const frames=new Map(); let frame=0, now=performance.now()
    const original=window.requestAnimationFrame
    window.requestAnimationFrame=cb=>{frames.set(++frame,cb);return frame}
    try {
      let hits=[]
      const sky=createSky(canvas,()=>hits.push(now))
      const runs={}
      for (const pattern of ['salvo','zipper','relay','glitter','palm','waterfall','chrysanthemum']){
        hits=[];now=performance.now(); sky.launch(.5,.4,{pattern,count:1})
        for(let i=0;frames.size&&i<400;i++){now+=16;const batch=[...frames.values()];frames.clear();batch.forEach(f=>f(now))}
        runs[pattern]=hits.map(n=>Math.round(n-hits[0]))
      }
      return runs
    } finally {window.requestAnimationFrame=original}
  })
  assert.deepEqual(result.salvo,[0,0,0,0,0,0])
  assert.equal(result.zipper.length,6)
  assert.ok(result.zipper.every((n,i)=>!i || n-result.zipper[i-1]>=100))
  assert.equal(result.relay.length,4)
  assert.ok(result.relay.every((n,i)=>!i || n-result.relay[i-1]>=340))
  for(const p of ['glitter','palm','waterfall','chrysanthemum']) assert.deepEqual(result[p],[0])
})
