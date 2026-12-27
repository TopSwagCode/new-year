import test from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, specialCooldown } from '../src/campaign.ts'
import { goal } from '../src/game.ts'
import { cities } from '../src/cities.ts'
import { maskFor } from '../src/masks.ts'

test('the starter token buys any one city; repeat visits are free', () => {
  for (const id of Object.keys(cities)) {
    const c = new Campaign()
    assert.equal(c.tokens,1)
    c.start(id)
    c.start(id)
    assert.equal(c.tokens,0)
    assert.throws(() => c.start(id === 'rome' ? 'tokyo' : 'rome'), /token/)
    assert.equal(Campaign.decode(c.encode(1234)).campaign.city,id)
  }
})
test('a fresh run keeps settings and records across reloads', () => {
  const c = new Campaign()
  c.start('london')
  assert.equal(c.complete(), false)
  Object.assign(c.game, { launched: goal, exploded: goal, earned: goal })
  c.mix.muteMusic = true
  assert.equal(c.complete(), true)
  assert.equal(c.complete(), false)
  const { campaign: restored } = Campaign.decode(c.encode(1234))
  restored.start('copenhagen')
  assert.equal(restored.game.launched, 0)
  assert.equal(restored.mix.muteMusic, true)
  assert.equal(restored.records.london.shows, 1)
  assert.equal(restored.specials.length, 0)
  assert.equal(restored.finished, false)
})

test('signature shells unlock on the boundary and share a persistent cooldown', () => {
  const c = new Campaign()
  c.start('london')
  c.game.launched = c.game.exploded = c.game.earned = 499
  assert.equal(c.special('union', 1000), false)
  c.game.launch()
  assert.equal(c.special('union', 1000), true)
  const { campaign: loaded } = Campaign.decode(c.encode(2000))
  assert.equal(loaded.special('union', 1000 + specialCooldown - 1), false)
  assert.equal(loaded.special('union', 1000 + specialCooldown), true)
  assert.equal(loaded.special('bus', 100000), false)
})

test('every destination gets a distinct renderable flag first and all signatures by 250k', () => {
  const flags = new Set()
  for (const city of Object.values(cities)) {
    const c = new Campaign(); c.start(city.id)
    c.game.launched = 499; assert.equal(c.specials.length,0)
    c.game.launch()
    const [flag] = c.specials
    assert.equal(c.specials.length,1)
    assert.ok(city.finale.some(cue => cue.special === flag.id))
    const mask = maskFor(flag.id)
    assert.ok(mask && !mask.text && mask.dots.length>100)
    flags.add(JSON.stringify(mask.dots))
    c.game.launched = 250000
    assert.equal(c.specials.length,city.specials.length)
    assert.deepEqual(city.specials.map(s=>s.at),[500,5000,25000,100000,250000])
    for (const local of city.specials.slice(1,4)) {
      const m=maskFor(local.id)
      assert.ok(m && !m.text && m.dots.length>30,`${city.name}: ${local.name}`)
      assert.ok(!flags.has(JSON.stringify(m.dots)),`${local.name} must have its own artwork`)
      flags.add(JSON.stringify(m.dots))
    }
  }
  assert.equal(flags.size,Object.keys(cities).length*4)
})

test('unknown saves, damaged ledgers and unknown cities are rejected', () => {
  const c = new Campaign(); c.start('london')
  const v = JSON.parse(c.encode(0))
  for (const patch of [{ version: 3 }, { city: 'unknown' }, { city: 'constructor' }, { slots: { london:{...v.slots.london,game:{...v.slots.london.game,money:500}} } }])
    assert.throws(() => Campaign.decode(JSON.stringify({ ...v, ...patch })))
})

test('tour milestones combine cities, persist exactly once and retain progress on replay', () => {
  const c = new Campaign()
  c.start('rome',0)
  Object.assign(c.game,{launched:249999,exploded:249999,earned:249999})
  assert.equal(c.tokens,0)
  c.game.launch()
  assert.equal(c.tokens,1)
  c.start('rio',0)
  Object.assign(c.game,{launched:249999,exploded:249999,earned:249999})
  c.start('rome',1000)
  assert.equal(c.game.money,1)
  assert.equal(c.tokens,0)
  c.game.launch()
  assert.equal(c.total,500000)
  const loaded = Campaign.decode(c.encode(1000)).campaign
  assert.equal(loaded.tokens,1)
  loaded.start('paris',1000)
  assert.equal(loaded.tokens,0)
  loaded.start('rome',1000)
  loaded.game.tick(1)
  Object.assign(loaded.game,{launched:goal,exploded:goal,earned:goal})
  const before = loaded.total
  loaded.complete(); loaded.start('rome',2000,true)
  assert.equal(loaded.total,before)
  assert.equal(loaded.game.launched,0)
})

test('parked launchers contribute to tokens with one five-minute cap even across saves', () => {
  const c = new Campaign(); c.start('rome',0)
  Object.assign(c.game,{launched:499900,exploded:499900,earned:499900})
  c.game.levels.auto = 2
  c.start('tokyo',0)
  c.updateInactive(100000)
  assert.equal(c.tokens,1)
  const loaded = Campaign.decode(c.encode(100000)).campaign
  loaded.updateInactive(86400000); loaded.updateInactive(86401000)
  loaded.start('rome',86401000)
  assert.equal(loaded.game.launched,500200)
  assert.equal(loaded.game.levels.auto,2)
  assert.equal(loaded.game.money,299)
})

test('v1 saves preserve current run and completed cities without double-counting launches', () => {
  const c = new Campaign(); c.start('london',0)
  Object.assign(c.game,{launched:goal,exploded:goal,earned:goal,money:123})
  c.complete()
  const legacy = {version:1,savedAt:100,city:'london',game:c.game.snapshot(),records:c.records,mix:c.mix,elapsed:10,cooldownUntil:30,finished:true}
  const m = Campaign.decode(JSON.stringify(legacy)).campaign
  assert.equal(m.total,goal); assert.equal(m.tokens,4); assert.equal(m.game.money,123)
  const active = Campaign.decode(JSON.stringify({...legacy,city:'tokyo',finished:false})).campaign
  assert.equal(active.total,2*goal)
  assert.equal(active.owns('london'),true)
  assert.equal(active.owns('tokyo'),true)
})
