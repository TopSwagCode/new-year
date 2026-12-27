import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, upgrades, goal } from '../src/game.ts'

test('an active first city reaches one million in 30–60 minutes', t => {
  // Reproducible conservative baseline: no lucky procs, one tap/second until
  // 10k, then one per ten seconds; shop every five seconds, cosmetics included.
  t.mock.method(Math, 'random', () => 1)
  const g = new Game(), milestones = {}
  let firstAuto, seconds = 0
  while (seconds < 3600 && g.launched < goal) {
    seconds++
    if (g.launched < 10_000 || seconds % 10 === 0) g.launch()
    g.tick(1)
    if (seconds % 5 === 0) {
      const [id] = Object.keys(upgrades).filter(k => g.canBuy(k)).sort((a,b) => g.cost(a) - g.cost(b))
      if (id) g.buy(id)
      if (!firstAuto && g.rate > 0) firstAuto = seconds
    }
    for (const mark of [1_000, 10_000, 100_000, 750_000, goal])
      if (g.launched >= mark && !milestones[mark]) milestones[mark] = seconds
  }
  t.diagnostic(`first auto ${firstAuto}s; milestone times (seconds): ${JSON.stringify(milestones)}`)
  assert.ok(firstAuto >= 60 && firstAuto <= 90)
  assert.ok(milestones[1_000] >= 180 && milestones[1_000] <= 300)
  assert.ok(milestones[goal] >= 1800 && milestones[goal] <= 3600)
})
