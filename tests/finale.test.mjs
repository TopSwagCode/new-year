import test from 'node:test'
import assert from 'node:assert/strict'
import { cities } from '../src/cities.ts'
import { scoreFinale } from '../src/finale.ts'

test('every million-launch show plays all local signatures and closes on the localized million',()=>{
  for (const city of Object.values(cities)) {
    const score=scoreFinale(city,'1.000.000')
    assert.deepEqual(score.map(c=>c.at),score.map(c=>c.at).sort((a,b)=>a-b))
    for (const s of city.specials) assert.equal(score.filter(c=>c.special===s.id).length,1)
    assert.ok(score.filter(c=>c.at<10 && c.count).length>=10)
    const lastSpecial=score.filter(c=>c.special).at(-1)
    assert.equal(lastSpecial.special,'text:1.000.000')
    assert.ok(lastSpecial.bell && lastSpecial.illuminate)
    assert.deepEqual(score.filter(c=>c.at>lastSpecial.at).map(c=>c.pattern),['waterfall','waterfall'])
  }
})
