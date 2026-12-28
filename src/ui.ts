import { goal, upgrades, type Upgrade } from './game.ts'
import { phases } from './cities.ts'
import { patterns, patternName } from './patterns.ts'
import type { Campaign } from './campaign.ts'
import { cash, fmt, t } from './i18n.ts'
import { upgradePaths } from './upgradeIcons.ts'

export function get<T extends HTMLElement = HTMLElement>(selector: string) {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error(`Missing game element: ${selector}`)
  return el
}
const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text }
export function createHUD(c: Campaign, onBuy: (id: Upgrade) => void) {
  const progress = get<HTMLProgressElement>('#progress'), sky = get<HTMLButtonElement>('.sky')
  const els = { count: get('#count'), money: get('#money'), site: get('#site'), city: get('#city'), rate: get('#rate'),
    hint: get('#hint'), phase: get('#phase'), loadout: get('#loadout'), empty: get('#bench-empty') }
  const select = get<HTMLSelectElement>('#special'), fire = get<HTMLButtonElement>('#fire-special')
  const finale = get<HTMLButtonElement>('#finale'), tools = get('.show-tools'), specialTools = get('#special-tools')
  const cardsEl = get('#cards'), ready = get('#bench-ready')
  let specialKey = ''
  const styles = get<HTMLSelectElement>('#shell-style'), control = get('#shell-control')
  let styleKey = ''
  const filter = get('#ready-filter'), onlyReady = get<HTMLInputElement>('#ready-only')
  onlyReady.onchange = render
  const groups = new Map<string,HTMLElement>()
  for (const kind of ['Click','Automation','Visual']) {
    const section=document.createElement('section'), heading=document.createElement('h3')
    section.className='bench-group'; section.hidden=true
    heading.dataset.i18n=kind; section.append(heading); cardsEl.append(section); groups.set(kind,section)
  }
  const cards = (Object.keys(upgrades) as Upgrade[]).sort((a,b) => upgrades[a].unlock-upgrades[b].unlock || upgrades[a].price-upgrades[b].price).map(id => {
    const u = upgrades[id], button = document.createElement('button')
    button.className = 'card'; button.dataset.kind = u.category; button.hidden = true
    button.innerHTML = `<span class="emblem" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="${upgradePaths[id]}"/></svg></span><span class="card-body"><small class="sr-only" data-i18n="${u.category}"></small><strong data-i18n="${u.name}"></strong><span data-i18n="${u.effect}"></span><span class="bonus"></span></span><span class="card-foot"><small class="level"></small><span class="price"></span></span>`
    groups.get(u.category)!.append(button)
    button.onclick = () => onBuy(id)
    return { id, button, level: button.querySelector<HTMLElement>('.level')!, price: button.querySelector<HTMLElement>('.price')!, bonus: button.querySelector<HTMLElement>('.bonus')! }
  })
  function currency(n: number) { return cash(n, c.site.currency) }
  function scene() {
    const city = t(c.site.name), label = t('Launch fireworks over {city}', { city })
    document.title = `One Million Fireworks · ${city}`
    get('.field').setAttribute('aria-label', label)
    progress.setAttribute('aria-label', t('Progress toward one million fireworks'))
    sky.setAttribute('aria-label', label)
    els.city.textContent = city; els.site.textContent = `${t('DISPLAY SITE')} · ${c.site.site}`
    specialKey = '';styleKey=''
    progress.max = goal
    get('#target').textContent = `/ ${fmt(goal)}`
    render()
  }
  function render() {
    const g = c.game
    put(els.count, fmt(g.launched)); put(els.money, currency(g.money)); put(els.rate, fmt(g.rate))
    put(els.loadout, t('{count} per launch · {money} per manual burst',{count:fmt(g.volley),money:currency(g.payout)}))
    put(els.phase, t([...phases].reverse().find(([at]) => g.launched >= at)![1]).toUpperCase())
    els.hint.hidden = g.launched > 0; progress.value = Math.min(goal, g.launched)
    let visible = 0, affordable = 0
    const shown = new Set<string>()
    for (const { id, button, level, price, bonus } of cards) {
      const u = upgrades[id]
      button.hidden = !g.hasDiscovered(id) || g.levels[id] >= u.max
      if (button.hidden) continue
      visible++
      if (u.category === 'Visual' && id !== 'gold')
        put(bonus,t('+{money} per manual rocket',{money:currency(g.multiplier)}))
      put(level, `${fmt(g.levels[id])}/${fmt(u.max)}`)
      button.disabled = !g.canBuy(id)
      if (!button.disabled) affordable++
      button.hidden = onlyReady.checked && button.disabled
      if (!button.hidden) shown.add(u.category)
      put(price, t('Buy · {price}',{price:currency(g.cost(id))}))
    }
    for (const [kind,section] of groups) section.hidden = !shown.has(kind)
    filter.hidden = !visible
    els.empty.hidden = shown.size > 0
    if (visible && !shown.size) put(els.empty,t('No upgrades affordable yet.'))
    ready.hidden = !affordable
    if (affordable) put(ready,t('{n} ready',{n:fmt(affordable)}))
    if (!visible) put(els.empty, t(cards.every(({id}) => g.levels[id] === upgrades[id].max) ? 'Fully upgraded' : 'Launch fireworks to discover upgrades.'))
    const specials = c.specials
    const available=patterns.filter(p=>p.at<=g.launched)
    if (styleKey!==`${c.city}:${available.length}`) {
      const old=styles.value
      styles.replaceChildren(new Option(t('Automatic'),''),...available.map(p=>new Option(t(patternName(p.id)),p.id)))
      if (available.some(p=>p.id===old)) styles.value=old
      control.hidden=available.length<2;styleKey=`${c.city}:${available.length}`
    }
    const key = `${c.city}:${specials.length}`
    if (specialKey !== key) {
      select.replaceChildren(...specials.map(s => new Option(t(s.name), s.id)))
      specialKey = key
    }
    const wait = Math.max(0, Math.ceil((c.cooldownUntil - Date.now()) / 1000))
    fire.disabled = wait > 0
    put(fire, wait ? t('Ready in {n}s',{n:fmt(wait)}) : t('Launch special'))
    tools.hidden = !specials.length && g.launched < goal
    specialTools.hidden = fire.hidden = !specials.length
    finale.hidden = g.launched < goal
  }
  return { render, scene, style:()=>styles.value }
}
