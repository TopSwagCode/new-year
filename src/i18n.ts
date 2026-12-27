import { interfaceRows } from './locales/interface.ts'
import { upgradeRows } from './locales/upgrades.ts'
import { showRows } from './locales/shows.ts'

export const languages = [
  ['en-GB','English'], ['da-DK','Dansk'], ['fr-FR','Français'], ['pt-BR','Português (Brasil)'],
  ['it-IT','Italiano'], ['zh-CN','简体中文'], ['ja-JP','日本語'], ['ar-AE','العربية'],
] as const
export type Locale = typeof languages[number][0]
export const isLocale = (v: unknown): v is Locale => languages.some(([code]) => code === v)
export const languageKey = 'one-million-fireworks.language'
export function detectLocale(tag: string): Locale {
  try {
    const locale = new Intl.Locale(tag)
    return languages.find(([code]) => locale.region ? code.endsWith('-' + locale.region) : code.startsWith(locale.language + '-'))?.[0] ?? 'en-GB'
  } catch (e) { if (!(e instanceof RangeError)) throw e; return 'en-GB' }
}
export let locale: Locale = 'en-GB'
export let preference: Locale | 'auto' = 'auto'
const dictionary = new Map<string, string[]>()
for (const data of [interfaceRows, upgradeRows, showRows]) for (const line of data.trim().split('\n')) {
  const row = line.split('|')
  if (row.length !== languages.length || row.some(s => !s) || dictionary.has(row[0])) throw Error(`Invalid translation row: ${row[0]}`)
  dictionary.set(row[0], row)
}
let column = 0
let decimal = new Intl.NumberFormat(locale)
const currencies = new Map<string, Intl.NumberFormat>()
export function configure(pref: Locale | 'auto', browserTag: string) {
  preference = pref
  locale = pref === 'auto' ? detectLocale(browserTag) : pref
  column = languages.findIndex(([code]) => code === locale)
  decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  currencies.clear()
}
export const fmt = (n: number) => decimal.format(n)
export function cash(n: number, currency: string) {
  let f = currencies.get(currency)
  if (!f) {
    f = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 })
    currencies.set(currency, f)
  }
  return f.format(n)
}
export function t(key: string, args: Record<string,string> = {}) {
  const phrase = dictionary.get(key)?.[column] ?? key
  return phrase.replace(/\{(\w+)\}/g, (_, name: string) => args[name] ?? `{${name}}`)
}
export function translatePage() {
  document.documentElement.lang = locale; document.documentElement.dir = locale === 'ar-AE' ? 'rtl' : 'ltr'
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-i18n]'))) {
    el.dataset.i18n ||= el.textContent!
    el.textContent = t(el.dataset.i18n)
  }
}
