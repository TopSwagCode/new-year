import { milestones, type City, type Cue } from './cities.ts'
import type { Visual } from './sky.ts'
import type { Soundtrack } from './audio.ts'
import { get } from './ui.ts'
import { t, fmt } from './i18n.ts'
import { scoreFinale } from './finale.ts'
import { goal } from './game.ts'

type Emit = (x: number, y: number, v: Visual) => void
export class Show {
  private queue: { message: () => string; preview?: string; barrage?: boolean }[] = []
  private remaining = 0
  private time = -1
  private cue = 0
  private score: Cue[] = []
  private number = -1
  private toast = get('#toast')
  private count = get('#countdown')
  private emit: Emit
  private sound: Soundtrack
  constructor(emit: Emit, sound: Soundtrack) { this.emit = emit; this.sound = sound }
  get running() { return this.time >= 0 }
  discover(names: string[]) {
    this.queue.unshift({message: () => t('Unlocked: {name}', {name:names.map(name => t(name)).join(' · ')})})
  }
  reset() {
    this.time = -1; this.cue = 0; this.number = -1; this.remaining = 0; this.queue = []; this.score = []
    this.toast.hidden = this.count.hidden = true
    document.body.classList.remove('finale', 'illuminated')
  }
  cross(city: City, before: number, after: number) {
    for (const at of [...new Set([...milestones, ...city.specials.map(s => s.at)])].sort((a,b) => a-b)) {
      if (before >= at || after < at) continue
      const special = city.specials.find(s => s.at === at)
      if (special) this.queue.push({ message: () => t('Unlocked: {name}', {name:t(special.name)}), preview: special.id })
      const i = milestones.indexOf(at)
      if (i !== -1) this.queue.push({ message: () => city.messages[i] ? t(city.messages[i]) : t('{n} fireworks launched!', {n:fmt(at)}), barrage: at === 50000 || at === 250000 })
    }
  }
  special(id: string) {
    this.sound.play('special')
    if (id.startsWith('pattern:')) { this.emit(.5,.32,{pattern:id.slice(8),radius:2,mega:true}); return }
    if (id.includes('!')) for (let i = 0; i < 3; i++) this.emit(.25+i*.25, .35, { pattern: 'starburst', radius: .75 })
    this.emit(.5, .32, { special: id })
  }
  begin(city: City) {
    this.reset(); this.score = scoreFinale(city, fmt(goal))
    this.time = 0; document.body.classList.add('finale'); this.count.hidden = false
  }
  private fire(cue: Cue) {
    if (cue.bell) this.sound.play('bell')
    if (cue.illuminate) document.body.classList.add('illuminated')
    if (cue.special) this.special(cue.special)
    for (let i = 0, n = cue.count ?? 0; i < n; i++)
      this.emit(cue.x ?? (i + .5) / n, cue.y ?? .17 + Math.sin(i / n * Math.PI) * .28, {
        pattern: cue.pattern ?? 'starburst', color: cue.color, radius: cue.mega ? 2.4 : 1.65, mega:cue.mega, trails: 2, progress: goal,
      })
  }
  step(dt: number) {
    if (this.running) {
      this.time += dt
      const n = Math.max(0, Math.ceil(10 - this.time))
      if (this.number !== n) {
        this.number = n; this.count.textContent = n ? fmt(n) : t('MIDNIGHT')
        if (n) this.sound.play('count')
      }
      this.count.hidden = this.time >= 11.6
      while (this.cue < this.score.length && this.score[this.cue].at <= this.time) this.fire(this.score[this.cue++])
      if (this.time >= this.score[this.score.length - 1].at + 4) {
        this.reset(); this.sound.play('victory'); return true
      }
    } else {
      this.remaining -= dt
      if (this.remaining <= 0) {
        const next = this.queue.shift()
        this.toast.hidden = !next
        if (next) {
          this.toast.textContent = next.message(); this.remaining = next.preview ? 4.5 : 3
          if (next.preview) this.special(next.preview)
          else this.sound.play('unlock')
          if (next.barrage) this.fire({ at: 0, count: 9, pattern: 'multi' })
        }
      }
    }
    return false
  }
}
