import { Game, goal, offlineCap } from './game.ts'
import { cities, isCityId, type CityId } from './cities.ts'
import { defaultMix, type Mix, type TrackChoice } from './audio.ts'

export const saveKey = 'one-million-fireworks.show.v1'
export const specialCooldown = 20_000
export const tokenInterval = 250_000
interface Slot { game: Game; elapsed: number; cooldownUntil: number; finished: boolean; cursor: number; until: number }
const fresh = (): Slot => ({game:new Game(),elapsed:0,cooldownUntil:0,finished:false,cursor:0,until:0})
interface RecordEntry { bestSeconds: number; clicks: number; earned: number; peakRate: number; shows: number }
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

export class Campaign {
  private slots = new Map<CityId,Slot>()
  private current = fresh()
  private playing = false
  get game() { return this.current.game }
  get elapsed() { return this.current.elapsed }
  set elapsed(value: number) { this.current.elapsed = value }
  get cooldownUntil() { return this.current.cooldownUntil }
  get finished() { return this.current.finished }
  city: CityId = 'london'
  records: Partial<Record<CityId, RecordEntry>> = {}
  mix = { ...defaultMix }
  showNewYear = true
  track?: TrackChoice
  get site() { return cities[this.city] }
  get specials() { return this.site.specials.filter(s => s.at <= this.game.launched) }
  owns(id: CityId) { return this.slots.has(id) }
  get total() {
    let n = Object.values(this.records).reduce((sum,r) => sum + r.shows * goal,0)
    for (const s of this.slots.values()) if (!s.finished) n += s.game.launched
    return n
  }
  get tokens() { return 1 + Math.floor(this.total/tokenInterval) - this.slots.size }
  launches(id: CityId) { return this.slots.get(id)?.game.launched ?? 0 }
  pause(now: number) {
    if (!this.playing) return
    this.playing = false; this.current.cursor = now; this.current.until = now + offlineCap * 1000
  }
  updateInactive(now: number) {
    for (const s of this.slots.values()) {
      if (s.finished || (s === this.current && this.playing)) continue
      const end = Math.min(now,s.until), seconds = (end-s.cursor)/1000
      if (seconds <= 0) continue
      if (s.game.launched < goal) s.elapsed += seconds
      s.game.offline(seconds); s.cursor = end
    }
  }
  start(id: CityId, now = Date.now(), replay = false) {
    if (!isCityId(id)) throw new Error('Unknown city.')
    this.updateInactive(now)
    if (!this.owns(id) && this.tokens < 1) throw new Error('A city token is required.')
    if (replay && !this.slots.get(id)?.finished) throw new Error('Only completed shows can be replayed.')
    if (this.city !== id) this.pause(now)
    if (!this.owns(id) || replay) this.slots.set(id,fresh())
    this.city = id; this.current = this.slots.get(id)!; this.playing = true
  }
  special(id: string, now: number) {
    if (now < this.cooldownUntil || !this.specials.some(s => s.id === id) || this.finished) return false
    this.current.cooldownUntil = now + specialCooldown
    return true
  }
  complete() {
    if (this.game.launched < goal || this.finished) return false
    const old = this.records[this.city]
    this.records[this.city] = {
      shows: (old?.shows ?? 0) + 1, bestSeconds: Math.min(old?.bestSeconds ?? Infinity, this.elapsed),
      clicks: (old?.clicks ?? 0) + this.game.clicks, earned: (old?.earned ?? 0) + this.game.earned,
      peakRate: Math.max(old?.peakRate ?? 0, this.game.peakRate),
    }
    this.current.finished = true
    return true
  }
  encode(now: number) {
    const slots = Object.fromEntries(Array.from(this.slots, ([id,s]) => [id, {
      ...s, game:s.game.snapshot(), ...(this.playing && id === this.city ? {cursor:now,until:now+offlineCap*1000} : {}),
    }]))
    return JSON.stringify({version:2,savedAt:now,city:this.city,slots,records:this.records,mix:this.mix,track:this.track,showNewYear:this.showNewYear})
  }
  static decode(raw: string) {
    const v: unknown = JSON.parse(raw)
    if (!object(v) || (v.version !== 1 && v.version !== 2) || !number(v.savedAt) || !isCityId(v.city) || !object(v.records) || !object(v.mix))
      throw new Error('Unrecognized show save.')
    const c = new Campaign()
    if (v.showNewYear !== undefined) {
      if (typeof v.showNewYear !== 'boolean') throw new Error('Invalid countdown setting.')
      c.showNewYear = v.showNewYear
    }
    if (v.track !== undefined && v.track !== 'shuffle' && !isCityId(v.track)) throw new Error('Invalid soundtrack.')
    c.track = v.track
    for (const [id, rec] of Object.entries(v.records)) {
      if (!isCityId(id) || !object(rec) || !number(rec.shows) || !Number.isSafeInteger(rec.shows) || rec.shows < 1 || !number(rec.bestSeconds) ||
        !number(rec.clicks) || !number(rec.earned) || !number(rec.peakRate)) throw new Error('Invalid city record.')
      c.records[id] = { shows: rec.shows, bestSeconds: rec.bestSeconds, clicks: rec.clicks, earned: rec.earned, peakRate: rec.peakRate }
    }
    const mix = v.mix
    if (!number(mix.music) || mix.music > 1 || !number(mix.effects) || mix.effects > 1 ||
      typeof mix.muteMusic !== 'boolean' || typeof mix.muteEffects !== 'boolean') throw new Error('Invalid audio settings.')
    c.mix = { music: mix.music, effects: mix.effects, muteMusic: mix.muteMusic, muteEffects: mix.muteEffects } satisfies Mix
    const slots = v.version === 1 ? {[v.city]:{...v,cursor:v.savedAt,until:v.savedAt+offlineCap*1000}} : v.slots
    if (!object(slots)) throw new Error('Invalid city saves.')
    for (const [id,s] of Object.entries(slots)) {
      if (!isCityId(id) || !object(s) || !number(s.elapsed) || !number(s.cooldownUntil) || typeof s.finished !== 'boolean' ||
        !number(s.cursor) || !number(s.until) || s.until < s.cursor || s.until-s.cursor > offlineCap*1000) throw new Error('Invalid city save.')
      const game = Game.restore(s.game)
      if (s.finished && (!c.records[id] || game.launched !== goal)) throw new Error('Invalid finished city.')
      c.slots.set(id,{game,elapsed:s.elapsed,cooldownUntil:s.cooldownUntil,finished:s.finished,cursor:s.cursor,until:s.until})
    }
    for (const id of Object.keys(c.records)) if (isCityId(id) && !c.owns(id)) {
      if (v.version !== 1) throw new Error('Missing completed city.')
      c.slots.set(id,fresh())
    }
    const current = c.slots.get(v.city)
    if (!current || !Number.isSafeInteger(c.total) || c.tokens < 0) throw new Error('Invalid city ownership.')
    c.city = v.city; c.current = current
    return { campaign: c, savedAt: v.savedAt }
  }
}
