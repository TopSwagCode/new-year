import { configure, detectLocale, languageKey, languages, locale, preference, t, type Locale } from './i18n.ts'
import { get } from './ui.ts'

const regions = ['GB','DK','FR','BR','IT','CN','JP','AE']
export function flag(region: string) {
  const el = document.createElement('span'), row = regions.indexOf(region)
  el.setAttribute('aria-hidden','true')
  if (row >= 0) {
    el.className = 'flag'
    el.style.backgroundPositionY = `${100 * row / (regions.length - 1)}%`
  } else el.textContent = region
  return el
}

export function setupLanguagePicker(refresh: () => void) {
  const dialog = get<HTMLDialogElement>('#languages')
  const grid = get('#language-options')
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('.language-trigger'))
  const detected = detectLocale(navigator.language)
  const nativeName = (code: Locale) => languages.find(([id]) => id === code)![1]
  function choose(value: Locale | 'auto') {
    configure(value,navigator.language)
    try {
      if (value === 'auto') localStorage.removeItem(languageKey)
      else localStorage.setItem(languageKey,value)
    } catch (e) {
      console.warn('Language preference could not be saved',e)
      const warning = get('#storage-warning'); warning.hidden = false; warning.textContent = t('Saving unavailable.')
    }
    dialog.close()
    refresh()
  }
  for (const value of ['auto', ...languages.map(([code]) => code)] as const) {
    const b = document.createElement('button')
    b.dataset.locale = value
    b.onclick = () => choose(value)
    grid.append(b)
  }
  function render() {
    const display = new Intl.DisplayNames([locale],{type:'language'})
    for (const b of Array.from(grid.querySelectorAll('button'))) {
      const value = b.dataset.locale
      const code = languages.find(([id]) => id === value)?.[0] ?? detected
      const title = document.createElement('strong'), subtitle = document.createElement('small')
      title.textContent = value === 'auto' ? t('Automatic') : nativeName(code)
      title.lang = value === 'auto' ? locale : code; title.dir = 'auto'
      subtitle.textContent = value === 'auto' ? nativeName(detected) : display.of(code) ?? code
      const icon = value === 'auto' ? document.createElement('span') : flag(new Intl.Locale(code).region!)
      if (value === 'auto') { icon.textContent = '◎'; icon.className = 'globe'; icon.setAttribute('aria-hidden','true') }
      const copy = document.createElement('span'); copy.append(title,subtitle)
      b.replaceChildren(icon,copy); b.setAttribute('aria-pressed',String(value === preference))
    }
    for (const trigger of triggers) {
      const name = document.createElement('bdi')
      name.textContent = nativeName(locale); name.lang = locale
      trigger.replaceChildren(flag(new Intl.Locale(locale).region!),name)
      trigger.setAttribute('aria-label',`${t('Language')} · ${nativeName(locale)}`)
      trigger.onclick = () => {
        dialog.showModal()
        get<HTMLButtonElement>('#language-options [aria-pressed=true]').focus()
      }
    }
  }
  return render
}
