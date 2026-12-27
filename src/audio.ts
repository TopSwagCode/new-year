export interface Mix { music: number; effects: number; muteMusic: boolean; muteEffects: boolean }
export type TrackChoice = CityId | 'shuffle'
export const defaultMix: Mix = { music: .22, effects: .42, muteMusic: false, muteEffects: false }
type Effect = 'launch' | 'burst' | 'big' | 'purchase' | 'unlock' | 'special' | 'count' | 'bell' | 'victory'

export class Soundtrack {
  private ctx?: AudioContext
  private effects?: GainNode
  private last = new Map<Effect, number>()
  mix: Mix
  track?: CityId
  choice?: TrackChoice
  private queue: CityId[] = []
  private playlist: CityId[]
  private revision = 0
  constructor(mix: Mix, privatePlayer: HTMLAudioElement, playlist: CityId[], load: (id: CityId) => Promise<string>, change: (choice: TrackChoice, id: CityId) => void, error: () => void) {
    this.playlist = playlist
    this.mix = mix; this.player = privatePlayer; this.load = load; this.change = change; this.report = error
    this.player.loop = true
    this.player.onerror = () => this.failed(this.player.error)
    this.player.onended = () => { if (this.choice === 'shuffle') void this.next() }
    this.update()
  }
  private player: HTMLAudioElement
  private load: (id: CityId) => Promise<string>
  private change: (choice: TrackChoice, id: CityId) => void
  private report: () => void
  private failed(error: unknown) {
    console.warn(`Could not load the ${this.track} soundtrack`,error)
    if (this.track && this.track !== 'london') void this.select('london')
    else this.report()
  }
  private next() {
    if (!this.queue.length) {
      this.queue = [...this.playlist]
      for (let i=this.queue.length-1; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1))
        ;[this.queue[i],this.queue[j]] = [this.queue[j],this.queue[i]]
      }
      const last = this.queue.length-1
      if (last > 0 && this.queue[last] === this.track) [this.queue[0],this.queue[last]] = [this.queue[last],this.queue[0]]
    }
    const id = this.queue.pop()
    if (!id) { this.report(); return }
    return this.loadTrack(id,'shuffle')
  }
  async select(choice: TrackChoice) {
    if (this.choice === choice && !this.player.error) return
    this.choice = choice
    this.player.loop = choice !== 'shuffle' || this.playlist.length < 2
    this.queue = []
    if (choice === 'shuffle') return this.next()
    if (choice === this.track && !this.player.error) { this.change(choice,choice); return }
    return this.loadTrack(choice, choice)
  }
  private async loadTrack(id: CityId, choice: TrackChoice) {
    const rev = ++this.revision
    this.player.pause(); this.track = id
    this.change(choice,id)
    try {
      const url = await this.load(id)
      if (rev !== this.revision) return
      this.player.src = url
      if (!document.hidden) this.resumeMusic()
    } catch (e) { if (rev === this.revision) this.failed(e) }
  }
  private resumeMusic() {
    if (!this.player.src || this.player.error || !this.player.paused) return
    void this.player.play().catch((e: unknown) => {
      if (e instanceof DOMException && (e.name === 'AbortError' || e.name === 'NotSupportedError')) return
      console.warn('Could not start music playback',e); this.report()
    })
  }

  async start() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      const compressor = this.ctx.createDynamicsCompressor()
      compressor.connect(this.ctx.destination)
      this.effects = this.ctx.createGain()
      this.effects.connect(compressor)
      this.update()
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    if (!document.hidden) this.resumeMusic()
  }

  update() {
    this.player.volume = this.mix.music; this.player.muted = this.mix.muteMusic
    if (!this.ctx || !this.effects) return
    this.effects.gain.setTargetAtTime(this.mix.muteEffects ? 0 : this.mix.effects, this.ctx.currentTime, .02)
  }
  pause() { this.player.pause(); if (this.ctx?.state === 'running') return this.ctx.suspend() }
  private tone(bus: GainNode, t: number, f: number, end: number, duration: number, volume: number, type: OscillatorType) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f, t); osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + .009)
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration)
    osc.connect(gain); gain.connect(bus); osc.start(t); osc.stop(t + duration + .02)
  }
  play(kind: Effect) {
    if (!this.ctx || !this.effects || this.ctx.state !== 'running' || this.mix.muteEffects) return
    const t = this.ctx.currentTime, bus = this.effects
    if (t - (this.last.get(kind) ?? -10) < (kind === 'launch' ? .14 : .10)) return
    this.last.set(kind, t)
    if (kind === 'launch') this.tone(bus, t, 330 + 80 * Math.random(), 1300, .32, .14, 'sine')
    else if (kind === 'burst' || kind === 'big') {
      const big = kind === 'big'
      this.tone(bus, t, big ? 180 : 240, 38 + 15 * Math.random(), big ? .5 : .24, .46, 'triangle')
      for (let i = 0; i < (big ? 6 : 3); i++) this.tone(bus, t + .04 + Math.random() * .18, 2100, 380, .024, .055, 'sawtooth')
    } else if (kind === 'bell') {
      for (let i = 0; i < 4; i++) for (const f of [196, 392, 589]) this.tone(bus, t + i * .72, f, f, 1.65, .17, 'sine')
    } else {
      const notes = { count: [392], purchase: [523, 784], unlock: [523, 659, 784, 1046],
        special: [784, 988, 1175], victory: [523, 659, 784, 1046, 1319] }[kind]
      notes.forEach((f, i) => this.tone(bus, t + i * .13, f, f, .3, .23, 'sine'))
    }
  }
}
import type { CityId } from './cities.ts'
