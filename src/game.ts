import { ids, upgrades, type Upgrade } from './economy.ts'
export { upgrades, type Upgrade }

export const goal = 1_000_000
export const offlineCap = 300
export const london = { name: 'London', currency: '£', goal, baseIncome: 1 }
const flightSteps = 8 // tenths of a second; one ledger entry per due time
type Batch = { due: number; count: number; credit: number }
const freshLevels = () => Object.fromEntries(ids.map(id => [id, 0])) as Record<Upgrade, number>

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid game record')
  return value as Record<string, unknown>
}
function integer(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > max)
    throw Error('Invalid game counter')
  return value
}

export class Game {
  launched = 0
  exploded = 0
  money = 0
  earned = 0
  clicks = 0
  levels = freshLevels()
  private discovered = new Set<Upgrade>()
  private partial = 0
  private carry = 0 // twentieths of a rocket
  private batteryClock = 0
  private flights: Batch[] = []

  get volley() { return 1 + this.levels.multi * upgrades.multi.step }
  get multiplier() { return 1 + this.levels.gold * upgrades.gold.step }
  get visualBonus() {
    return ids.reduce((sum,id) => sum + (upgrades[id].category === 'Visual' && id !== 'gold' ? this.levels[id] : 0), 0)
  }
  get payout() { return (1 + this.visualBonus + this.levels.power * upgrades.power.step) * this.multiplier }
  get radius() { return 1 + this.levels.radius * upgrades.radius.step }
  get rapidInterval() { return this.levels.rapid ? 0.65 - this.levels.rapid * upgrades.rapid.step : 0 }
  private get salvo() { return this.levels.battery * upgrades.battery.step }
  get rate() {
    return this.levels.auto * upgrades.auto.step + this.salvo + this.levels.factory * upgrades.factory.step
      + this.levels.corp * upgrades.corp.step + this.levels.network * upgrades.network.step
  }
  // Producers never expire or lose levels within a city.
  get peakRate() { return this.rate }

  cost(id: Upgrade) { return Math.ceil(upgrades[id].price * upgrades[id].growth ** this.levels[id]) }
  hasDiscovered(id: Upgrade) { return this.discovered.has(id) }
  private discover() {
    for (const id of ids)
      if (!this.discovered.has(id) && (this.levels[id] || this.canBuy(id))) this.discovered.add(id)
  }
  canBuy(id: Upgrade) {
    const u = upgrades[id]
    return this.launched >= u.unlock && this.levels[id] < u.max && this.money >= this.cost(id)
  }
  buy(id: Upgrade) {
    if (!this.canBuy(id)) return false
    this.discover()
    this.money -= this.cost(id)
    this.levels[id]++
    return true
  }

  private schedule(count: number, credit: number, due: number) {
    if (!count) return
    const slot = this.flights.find(f => f.due === due)
    if (slot) { slot.count += count; slot.credit += credit }
    else this.flights.push({ count, credit, due })
  }
  private settle(count: number, credit: number) {
    this.exploded += count
    this.earned += credit
    this.money += credit
  }
  launch() {
    const room = goal - this.launched
    let count = 0
    if (room > 0) {
      this.clicks++
      const barrage = this.clicks % 10 === 0 ? this.levels.barrage * upgrades.barrage.step : 0
      count = Math.min(room, this.volley * (1 + barrage))
      const lucky = count < room && this.levels.lucky > 0 && Math.random() < this.levels.lucky * upgrades.lucky.step
      if (lucky) count++
      this.launched += count
      this.discover()
      this.schedule(count, this.payout * (count + (lucky ? 2 : 0)), flightSteps)
    }
    return { count, payout: this.payout, radius: this.radius }
  }

  private produce(steps: number) {
    const units = this.carry + steps * 2 * (this.rate - this.salvo)
    const clock = this.batteryClock + steps
    const count = Math.min(goal - this.launched, Math.floor(units / 20) + Math.floor(clock / 10) * this.salvo)
    this.carry = units % 20
    this.batteryClock = clock % 10
    this.launched += count
    return count
  }

  tick(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return 0
    // Even the slowest producer fills the city in 2M seconds.
    const elapsed = this.partial + Math.min(seconds, 2 * goal + 1) * 10
    const steps = Math.floor(elapsed + 1e-9)
    this.partial = Math.max(0, elapsed - steps)
    if (!steps) return 0
    for (const f of this.flights) {
      f.due -= steps
      if (f.due <= 0) this.settle(f.count, f.credit)
    }
    this.flights = this.flights.filter(f => f.due > 0)

    const start = this.launched
    // All but the last flight window have already burst. Fast-forward them
    // in one batch even for a long offline interval.
    if (steps > flightSteps) {
      const matured = this.produce(steps - flightSteps)
      this.settle(matured, matured * this.multiplier)
    }
    for (let left = Math.min(steps, flightSteps); left > 0; left--) {
      const count = this.produce(1)
      this.schedule(count, count * this.multiplier, flightSteps - left + 1)
    }
    this.discover()
    return this.launched - start
  }
  offline(seconds: number) { return this.tick(Math.min(seconds, offlineCap)) }

  snapshot() {
    return {
      launched: this.launched, exploded: this.exploded, money: this.money, earned: this.earned,
      clicks: this.clicks, levels: { ...this.levels }, partial: this.partial, carry: this.carry,
      batteryClock: this.batteryClock, flights: this.flights.map(f => ({ ...f })), discovered: ids.filter(id => this.hasDiscovered(id)),
    }
  }
  static restore(value: unknown) {
    const s = record(value), levels = record(s.levels), game = new Game()
    for (const id of ids) game.levels[id] = integer(levels[id], upgrades[id].max)
    game.launched = integer(s.launched, goal)
    game.exploded = integer(s.exploded, game.launched)
    game.clicks = integer(s.clicks, game.launched)
    game.earned = integer(s.earned, game.exploded * game.payout * 3)
    game.money = integer(s.money, game.earned)
    game.carry = integer(s.carry, 19)
    game.batteryClock = integer(s.batteryClock, 9)
    if (typeof s.partial !== 'number' || !(s.partial >= 0 && s.partial < 1)) throw Error('Invalid game clock')
    game.partial = s.partial
    if (!Array.isArray(s.flights) || s.flights.length > flightSteps) throw Error('Invalid flights')
    let flying = 0
    for (const raw of s.flights) {
      const f = record(raw), due = integer(f.due, flightSteps), count = integer(f.count, goal)
      const credit = integer(f.credit, count * game.payout * 3)
      if (!due || !count || credit < count || game.flights.some(b => b.due === due)) throw Error('Invalid flight')
      game.flights.push({ due, count, credit })
      flying += count
    }
    if (game.launched !== game.exploded + flying || game.earned < game.exploded)
      throw Error('Inconsistent game totals')
    if (s.discovered !== undefined) {
      if (!Array.isArray(s.discovered)) throw Error('Invalid discoveries')
      for (const id of s.discovered) {
        if (!ids.includes(id) || upgrades[id as Upgrade].unlock > game.launched) throw Error('Invalid discovery')
        game.discovered.add(id)
      }
    }
    game.discover()
    return game
  }
}
