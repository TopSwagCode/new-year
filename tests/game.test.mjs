import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, upgrades, goal } from '../src/game.ts'

test('flight batches settle once, at their own launch price and time', () => {
  const g = new Game()
  for (let i = 0; i < 5; i++) g.launch()
  assert.equal(g.money, 0)
  g.tick(.8)
  g.launch()
  assert.equal(g.buy('power'), true)
  g.tick(.4)
  assert.deepEqual(g.launch(), { count: 1, payout: 2, radius: 1 })
  g.tick(.4)
  assert.equal(g.money, 1)
  g.tick(2)
  assert.deepEqual([g.money, g.earned, g.launched, g.exploded], [3, 8, 7, 7])
})

test('all upgrade prices grow and enforce unlock, level and funds', () => {
  for (const [id, u] of Object.entries(upgrades)) {
    const g = new Game()
    assert.equal(g.buy(id), false)
    g.money = Number.MAX_SAFE_INTEGER
    if (u.unlock > 0) assert.equal(g.buy(id), false)
    g.launched = u.unlock
    let price = 0
    for (let i = 0; i < u.max; i++) {
      assert.ok(g.cost(id) > price)
      price = g.cost(id)
      const before = g.money
      assert.equal(g.buy(id), true)
      assert.equal(g.money, before - price)
    }
    assert.equal(g.buy(id), false)
  }
})

test('manual power, tenth-click barrages, lucky bonus and rapid interval', t => {
  const g = new Game()
  Object.assign(g.levels, { multi: 2, power: 1, radius: 1, barrage: 1, lucky: 1, rapid: 1 })
  t.mock.method(Math, 'random', () => 1)
  for (let i = 0; i < 9; i++) assert.equal(g.launch().count, 3)
  Math.random.mock.mockImplementation(() => 0)
  assert.deepEqual(g.launch(), { count: 7, payout: 3, radius: 1.3 })
  g.tick(1)
  assert.equal(g.earned, 36 * 3)
  const delay = g.rapidInterval
  g.levels.rapid++
  assert.ok(g.rapidInterval > 0 && g.rapidInterval < delay)
})

test('discovery requires funds and launch milestone, persists after spending and across reloads', () => {
  const g = new Game()
  for (let i=0; i<8; i++) g.launch()
  assert.equal(g.hasDiscovered('radius'),false)
  g.tick(.8)
  assert.equal(g.hasDiscovered('radius'),true)
  g.buy('power')
  assert.equal(g.canBuy('radius'),false)
  assert.equal(Game.restore(g.snapshot()).hasDiscovered('radius'),true)
  g.money = 35
  g.launch()
  assert.equal(g.hasDiscovered('multi'),false)
  while (g.launched < 12) g.launch()
  assert.equal(g.hasDiscovered('multi'),true)
})

test('all visual ranks add manual income, and gold doubles it without repricing flights', () => {
  const g = new Game()
  let expected = 1
  for (const [id,u] of Object.entries(upgrades)) if (u.category === 'Visual' && id !== 'gold') {
    g.levels[id]++; assert.equal(g.payout,++expected)
  }
  g.launch(); g.levels.gold = 1; g.launch(); g.tick(1)
  assert.equal(g.earned,expected * 3)
})

test('automatic production carries fractions, fires salvos, and does not use click power', () => {
  const g = new Game()
  Object.assign(g.levels, { auto: 1, battery: 1, power: 2, gold: 1 })
  assert.equal(g.tick(.9), 0)
  assert.equal(g.tick(.1), 6)
  assert.equal(g.money, 0)
  assert.equal(g.tick(1), 7)
  assert.equal(g.money, 12)
  assert.equal(g.peakRate, 6.5)
})

test('offline cap and aggregate settlement match fine ticks, even with a pending manual flight', () => {
  const a = new Game()
  a.launched = a.exploded = a.earned = 10_000
  Object.assign(a.levels, { auto: 3, factory: 2, power: 2, battery: 1 })
  a.tick(.13)
  a.launch()
  const b = Game.restore(JSON.parse(JSON.stringify(a.snapshot())))
  const generated = a.offline(86_400)
  for (let i = 0; i < 3000; i++) b.tick(.1)
  assert.equal(generated, 300 * 87.5)
  const sa = a.snapshot(), sb = b.snapshot()
  // Fractional clock round-off is below one nanosecond.
  assert.ok(Math.abs(sa.partial - sb.partial) < 1e-8)
  assert.deepEqual({ ...sa, partial: 0 }, { ...sb, partial: 0 })
  assert.deepEqual(Game.restore(sa).snapshot(), sa)
})

test('goal clips final volley and still settles it', () => {
  const g = new Game()
  g.launched = goal - 1
  g.levels.multi = 1
  assert.equal(g.launch().count, 1)
  assert.equal(g.launch().count, 0)
  assert.equal(g.tick(3), 0)
  assert.equal(g.money, 1)
})

test('reject invalid saves and keep snapshots independent', () => {
  const g = new Game()
  g.launch()
  const s = g.snapshot()
  for (const bad of [null, {}, { ...s, earned: Infinity }, { ...s, flights: [] },
    { ...s, levels: {} }, { ...s, levels: { ...s.levels, auto: -1 } }, { ...s, partial: NaN }])
    assert.throws(() => Game.restore(bad))
  s.flights[0].credit = 999
  s.levels.power = 3
  assert.throws(() => Game.restore(s))
  g.tick(1)
  assert.equal(g.money, 1)
  assert.equal(g.levels.power, 0)
})
