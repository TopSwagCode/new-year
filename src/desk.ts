import { cities, cityZones } from './cities.ts'
import type { Campaign } from './campaign.ts'
import type { Soundtrack } from './audio.ts'
import { get } from './ui.ts'
import { cash, fmt, t } from './i18n.ts'
import { secondsToNewYear } from './newYear.ts'
import { goal } from './game.ts'
import { tracks, availableChoice, trackLabel } from './media.ts'

export function setupDesk(c: Campaign, audio: Soundtrack, save: () => void, choose: () => void, replay: () => void) {
  const options = get<HTMLDialogElement>('#options'), victory = get<HTMLDialogElement>('#victory')
  const track = get<HTMLSelectElement>('#track-select')
  const clock = get('#new-year-clock'), time = get('#new-year-time')
  const toggle = get<HTMLInputElement>('#show-new-year')
  toggle.checked = c.showNewYear
  const cityTime = get('#city-year-time'), cityLabel = get('#city-year-label')
  function countdown(seconds: number) {
    if (!seconds) return t('Happy New Year!')
    const two = (v: number) => (v < 10 ? fmt(0) : '') + fmt(v)
    const hms = [Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(two).join(':')
    return t('{d}d {time}',{d:fmt(Math.floor(seconds/86400)),time:hms})
  }
  function refreshClock() {
    clock.hidden = !c.showNewYear
    if (clock.hidden || document.hidden) return
    const now = new Date()
    time.textContent = countdown(secondsToNewYear(now))
    cityLabel.textContent = t('New Year · {city}',{city:t(c.site.name)})
    cityTime.textContent = countdown(secondsToNewYear(now,cityZones[c.city]))
  }
  toggle.onchange = () => { c.showNewYear = toggle.checked; refreshClock(); save() }
  refreshClock()
  window.setInterval(refreshClock,1000)
  document.addEventListener('visibilitychange',refreshClock)
  track.onchange = () => {
    if (track.value === 'shuffle') { void audio.select('shuffle'); return }
    const city = tracks.find(item => item.id === track.value)
    if (!city) throw new Error('Unknown soundtrack.')
    void audio.select(city.id)
  }
  for (const key of ['music', 'effects'] as const) {
    const input = get<HTMLInputElement>(`#${key}`)
    input.value = String(c.mix[key] * 100)
    input.oninput = () => { c.mix[key] = Number(input.value) / 100; audio.update() }
    input.onchange = save
  }
  for (const key of ['muteMusic', 'muteEffects'] as const) {
    const input = get<HTMLInputElement>(`#${key}`)
    input.checked = c.mix[key]
    input.onchange = () => { c.mix[key] = input.checked; audio.update(); save() }
  }
  const refreshSettings = () => {
    refreshClock()
    track.replaceChildren(new Option(trackLabel('shuffle'),'shuffle'),...tracks.map(city => new Option(trackLabel(city.id),city.id)))
    track.value = availableChoice(c.track ?? c.city)
    get('#now-playing').textContent = audio.track ? trackLabel(audio.track) : ''
  }
  const scores = get<HTMLDialogElement>('#scores')
  get('#highscores').onclick = () => {
    const list = get('#records')
    list.replaceChildren()
    for (const city of Object.values(cities).sort((a,b) => (c.records[a.id]?.bestSeconds ?? Infinity) - (c.records[b.id]?.bestSeconds ?? Infinity))) {
      const r = c.records[city.id]
      if (!r) continue
      const row = document.createElement('li'), title = document.createElement('strong'), details = document.createElement('span')
      title.textContent = t(city.name)
      details.textContent = t('{n} complete · best {time} · {clicks} clicks · {money} earned · peak {rate}/s', {
        n: fmt(r.shows), time: `${fmt(Math.floor(r.bestSeconds / 60))}:${String(Math.floor(r.bestSeconds % 60)).padStart(2,'0')}`,
        clicks: fmt(r.clicks), money: cash(r.earned, city.currency), rate: fmt(r.peakRate),
      })
      row.append(title,details); list.append(row)
    }
    if (!list.childElementCount) {
      const empty = document.createElement('li')
      empty.className = 'empty-score'; empty.textContent = t('Complete a city to set your first record.')
      list.append(empty)
    }
    scores.showModal()
  }
  get('#settings').onclick = () => { refreshSettings(); options.showModal() }
  get('#switch-city').onclick = () => { options.close(); choose() }
  victory.oncancel = e => e.preventDefault()
  const finish = () => {
    get('#winner').textContent = t('{city} complete!',{city:t(c.site.name)})
    get('#total-result').textContent = t('{n} fireworks launched!',{n:fmt(goal)})
    get('#result').textContent = t('Choose a city for an encore.')
    const travel = document.createElement('button'), again = document.createElement('button')
    travel.textContent = t('Change city')
    travel.onclick = () => { victory.close(); choose() }
    again.textContent = t('Replay {city}',{city:t(c.site.name)})
    again.onclick = () => { victory.close(); replay() }
    get('#destinations').replaceChildren(travel,again)
    if (!victory.open) victory.showModal()
  }
  return { finish, refreshSettings, refreshClock }
}
