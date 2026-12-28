import './style.css'
import './bench.css'
import { Campaign, saveKey } from './campaign.ts'
import { Soundtrack, type TrackChoice } from './audio.ts'
import { goal, offlineCap, upgrades } from './game.ts'
import { milestones, type CityId } from './cities.ts'
import { patterns, choosePattern } from './patterns.ts'
import { setupDesk } from './desk.ts'
import { availableChoice, musicURL, skylineLoader, trackLabel, tracks } from './media.ts'
import { createSky, type Visual } from './sky.ts'
import { Show } from './show.ts'
import { createHUD, get } from './ui.ts'
import { configure, fmt, isLocale, languageKey, t, translatePage } from './i18n.ts'
import { setupPicker } from './picker.ts'

const note = get('.note'), warning = get('#storage-warning')
let c = new Campaign(), writable = true, started = false
configure('auto', navigator.language)
function warn(message: string, cause: unknown) {
  warning.dataset.i18n = message; warning.textContent = t(message); warning.hidden = false; console.warn(message, cause)
}
try {
  const lang = localStorage.getItem(languageKey)
  if (isLocale(lang)) configure(lang,navigator.language)
  const raw = localStorage.getItem(saveKey)
  if (raw !== null) ({campaign:c} = Campaign.decode(raw))
} catch (e) {
  writable = false
  warn('Your previous save could not be read. This session will not overwrite it.', e)
}
let hiddenAt = document.hidden ? Date.now() : 0
function save() {
  if (!c.owns(c.city) || !writable) return
  try { localStorage.setItem(saveKey, c.encode(hiddenAt || Date.now())) }
  catch (e) { writable = false; warn('Saving unavailable.', e) }
}
const audio = new Soundtrack(c.mix,get<HTMLAudioElement>('#soundtrack'),tracks.map(city=>city.id),musicURL,(choice,id) => {
  c.track = choice
  get<HTMLSelectElement>('#track-select').value = choice
  get('#now-playing').textContent = trackLabel(id)
  save()
},() => { note.textContent = t('Audio unavailable.') })
let interacted = false
function enableAudio() {
  interacted = true
  void audio.start().catch(e => { note.textContent = t('Audio unavailable.'); console.warn('Audio unavailable', e) })
}
const sky = get<HTMLButtonElement>('.sky')
const background = skylineLoader(sky)
void background('london')
const renderer = createSky(get('canvas'), big => audio.play(big ? 'big' : 'burst'))
const show = new Show(renderer.launch, audio)
const hud = createHUD(c, id => {
  if (!show.running && !c.finished && c.game.buy(id)) {
    audio.play('purchase'); note.textContent = t('Installed: {name}',{name:t(upgrades[id].name)})
    save(); hud.render()
  }
})
let nextSignature = 0, nextPaint = 0, nextSave = 0
const upgradeIds = Object.keys(upgrades) as (keyof typeof upgrades)[]
let seen = new Set(upgradeIds.filter(id => c.game.hasDiscovered(id)))
function reveal() {
  const found = upgradeIds.filter(id => c.game.hasDiscovered(id) && !seen.has(id))
  if (!found.length) return
  found.forEach(id => seen.add(id))
  show.discover(found.map(id => upgrades[id].name))
  hud.render(); save()
}
const greeting = () => t('{city} is looking up. Make it count.', {city:t(c.site.name)})
function openTour() {
  c.pause(Date.now()); started = false; holding = undefined; save(); picker.open()
}
function enter(id: CityId,track: TrackChoice,replay = false) {
  const before = c.launches(id)
  c.start(id, Date.now(), replay); renderer.clear(); show.reset(); nextSignature = 0
  desk.refreshClock()
  void background(id); void audio.select(track)
  seen = new Set(upgradeIds.filter(key => c.game.hasDiscovered(key)))
  started = true; previous = performance.now(); enableAudio(); hud.scene(); note.textContent = greeting()
  const added = c.game.launched - before
  if (added > 0) note.textContent = t('While away: {n} launches.',{n:fmt(added)})
  if (c.finished) desk.finish()
  save()
}
const desk = setupDesk(c, audio, save, openTour, () => enter(c.city,availableChoice(c.track ?? c.city),true))
function crossings(before: number) {
  const after = c.game.launched
  reveal()
  if (after <= before) return
  show.cross(c.site, before, after)
  const pattern = patterns.find(p => before < p.at && p.at <= after)
  if (pattern) note.textContent = t('Unlocked: {name}',{name:t(pattern.id[0].toUpperCase()+pattern.id.slice(1))})
  if (pattern || milestones.some(at => before < at && after >= at) || c.site.specials.some(s => before < s.at && after >= s.at)) save()
}
function catchUp(since: number) {
  if (c.finished || show.running) return
  const seconds = Math.max(0, Math.min(offlineCap, (Date.now() - since) / 1000))
  const before = c.game.launched
  if (before < goal) c.elapsed += seconds
  const added = c.game.offline(seconds)
  if (added) note.textContent = t('While away: {n} launches.',{n:fmt(added)})
  crossings(before); save()
}
function visual(count: number): Visual {
  const g = c.game, l = g.levels
  return { count, pattern: hud.style() || choosePattern(g.launched), radius: g.radius + Math.min(.6, g.rate / 5000), progress: g.launched, sparkles: l.sparkles, trails: l.trails,
    rainbowLevel: l.rainbow, gold: !!l.gold && Math.random() < .15,
    double: Math.random() < l.double * .12, chain: Math.random() < l.chain * .1, mega: Math.random() < l.mega * .1 }
}
function emit(x: number, y: number, count: number) {
  if (!count) return
  renderer.launch(x, y, visual(count)); audio.play('launch')
  if (c.specials.length && performance.now() > nextSignature && Math.random() < .035) {
    show.special(c.specials[Math.floor(Math.random() * c.specials.length)].id)
    nextSignature = performance.now() + 18000
  }
}
function manual(x: number, y: number) {
  if (show.running || c.finished) return
  const before = c.game.launched
  const { count } = c.game.launch()
  emit(x, y, count); crossings(before); hud.render()
}
function aim(e: MouseEvent) {
  const r = sky.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
}
let holding: { x: number; y: number; wait: number; id: number } | undefined
let repeated = false
sky.onpointerdown = e => {
  if (e.button || !e.isPrimary) return
  repeated = false
  if (!c.game.rapidInterval || show.running || c.finished) return
  holding = { ...aim(e), wait: c.game.rapidInterval, id: e.pointerId }
  sky.setPointerCapture(e.pointerId)
}
sky.onpointermove = e => { if (holding?.id === e.pointerId) Object.assign(holding, aim(e)) }
sky.onlostpointercapture = sky.onpointercancel = sky.onpointerup = () => { holding = undefined }
sky.onclick = e => {
  if (e.detail && repeated) return
  const { x, y } = e.detail ? aim(e) : { x: .25 + Math.random() * .5, y: .15 + Math.random() * .35 }
  manual(x, y)
}
get('#fire-special').onclick = () => {
  const id = get<HTMLSelectElement>('#special').value
  if (!show.running && c.special(id, Date.now())) { show.special(id); save(); hud.render() }
}
const lockDesk = (locked: boolean) => {
  for (const sel of ['aside', '.show-tools', '.hud-actions', '.sky']) get(sel).inert = locked
}
get('#finale').onclick = () => {
  if (c.game.launched < goal || show.running || c.finished) return
  holding = undefined; renderer.clear(); show.begin(c.site); lockDesk(true); save()
}
const small = matchMedia('(max-width: 700px), (max-height: 480px) and (max-width: 1000px)')
const header = get('header')
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--hud-height', `${header.offsetHeight}px`)
}).observe(header)
const adapt = () => { get<HTMLDetailsElement>('#console').open = !small.matches }
small.addEventListener('change', adapt); adapt()
function refresh() { translatePage(); hud.scene(); desk.refreshSettings(); note.textContent = greeting() }
refresh()
let previous = performance.now()
const picker = setupPicker(c,enter,refresh)
let nextTourUpdate = 0
function frame(now: number) {
  const dt = Math.max(0, (now - previous) / 1000)
  previous = now
  if (!document.hidden && now >= nextTourUpdate) { picker.update(); nextTourUpdate = now + 1000 }
  if (started && !document.hidden) {
    if (!c.finished) {
      const before = c.game.launched
      if (before < goal) c.elapsed += Math.min(dt, offlineCap)
      const produced = c.game.tick(Math.min(dt, offlineCap))
      if (!show.running) {
        if (produced) emit(.15 + Math.random() * .7, .12 + Math.random() * .43, produced)
        crossings(before)
        if (holding) {
          holding.wait -= dt
          if (holding.wait <= 0) { repeated = true; manual(holding.x, holding.y); holding.wait = c.game.rapidInterval }
        }
      }
      if (show.step(Math.min(dt, .25)) && c.complete()) {
        save(); lockDesk(false); desk.finish()
      }
    }
    if (now >= nextPaint) { hud.render(); nextPaint = now + 150 }
    if (now >= nextSave) { save(); nextSave = now + 10000 }
  }
  requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { holding = undefined; hiddenAt = Date.now(); save(); void audio.pause() }
  else {
    const since = hiddenAt; hiddenAt = 0
    if (started && since) catchUp(since)
    previous = performance.now()
    if (interacted) enableAudio()
  }
})
window.addEventListener('pagehide', save)
requestAnimationFrame(frame)
