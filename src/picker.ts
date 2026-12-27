import { cities, type CityId } from './cities.ts'
import { tokenInterval, type Campaign } from './campaign.ts'
import { fmt, locale, t } from './i18n.ts'
import { flag, setupLanguagePicker } from './languagePicker.ts'
import { availableChoice, trackFor, trackLabel } from './media.ts'
import type { TrackChoice } from './audio.ts'
import { get } from './ui.ts'
const previews = import.meta.glob<string>('./assets/cities/previews/*.jpg',{ eager:true, import:'default' })

export function setupPicker(c: Campaign, start: (id: CityId, track: TrackChoice) => void, refresh: () => void) {
  const dialog = get<HTMLDialogElement>('#picker'), choices = get('#city-choices'), action = get<HTMLButtonElement>('#start-city')
  const meter = get<HTMLProgressElement>('#token-meter')
  meter.max = tokenInterval
  const renderLanguages = setupLanguagePicker(() => { refresh(); render() })
  let selected = c.city
  const travel = get<HTMLSelectElement>('#travel-track')
  const cards = Object.values(cities).map(city => {
    const b = document.createElement('button'), name = document.createElement('strong'), country = document.createElement('small')
    b.dataset.city = city.id
    const preview = previews[`./assets/cities/previews/${city.id}.jpg`] ?? previews['./assets/cities/previews/london.jpg']
    b.style.backgroundImage = `linear-gradient(0deg,#071326 3%,transparent 90%),url("${preview}")`
    const status = document.createElement('small')
    b.append(flag(city.country),name, country,status); choices.append(b)
    b.onclick = () => { selected = city.id; render() }
    return { b, name, country, city,status }
  })
  function render() {
    const regions = new Intl.DisplayNames([locale], {type:'region'})
    for (const {b,name,country,city} of cards) {
      b.setAttribute('aria-pressed', String(city.id === selected))
      name.textContent = t(city.name); country.textContent = regions.of(city.country) ?? city.country
    }
    const prev = travel.value
    const current = availableChoice(c.track ?? c.city), destination = trackFor(selected)
    travel.replaceChildren(new Option(t('City music: {name}',{name:trackLabel(destination)}),'city'),
      ...(current === 'shuffle' ? [] : [new Option(t('Keep playing: {name}',{name:trackLabel(current)}),'keep')]),
      new Option(trackLabel('shuffle'),'shuffle'))
    travel.value = prev || (current === 'shuffle' ? 'shuffle' : 'city')
    get('#travel-music').hidden = !c.owns(c.city) || selected === c.city
    renderLanguages()
    balances()
  }
  function balances() {
    c.updateInactive(Date.now())
    for (const {city,status} of cards) status.textContent = c.owns(city.id) ? t('{n} fireworks launched!',{n:fmt(c.launches(city.id))}) : t('Unlock · 1 token')
    get('#token-balance').textContent = t('City tokens: {n}',{n:fmt(c.tokens)})
    get('#next-token').textContent = t('Next token in {n} launches across all cities.',{n:fmt(tokenInterval - c.total % tokenInterval)})
    meter.value = c.total % tokenInterval
    action.textContent = t(c.owns(selected) ? 'Resume show' : 'Unlock · 1 token')
    action.disabled = !c.owns(selected) && c.tokens < 1
  }
  action.onclick = () => {
    const keep = c.owns(c.city) && (selected === c.city || travel.value === 'keep')
    dialog.close(); start(selected,availableChoice(keep ? c.track ?? c.city : travel.value === 'shuffle' ? 'shuffle' : selected))
  }
  dialog.oncancel = e => e.preventDefault()
  const open = () => { selected = c.city; travel.selectedIndex = -1; render(); dialog.showModal() }
  open()
  return {open,update:() => { if (dialog.open) balances() }}
}
