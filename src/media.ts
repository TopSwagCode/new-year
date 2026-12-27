import { cities, type CityId } from './cities.ts'
import type { TrackChoice } from './audio.ts'
import { locale, t } from './i18n.ts'

const music = import.meta.glob<string>('./assets/cities/*.mp3',{import:'default',query:'?url&no-inline'})
const pictures = import.meta.glob<string>('./assets/cities/*.png',{import:'default',query:'?url&no-inline'})
const key = (id: CityId, ext: string) => `./assets/cities/${id}.${ext}`
export const tracks = Object.values(cities).filter(city => key(city.id,'mp3') in music)
export const trackFor = (id: CityId): CityId => key(id,'mp3') in music ? id : 'london'
export const availableChoice = (choice: TrackChoice) => choice === 'shuffle' ? choice : trackFor(choice)
export function trackLabel(choice: TrackChoice) {
  if (choice === 'shuffle') return t('Random (shuffle)')
  const city = cities[choice]
  return `${t(city.name)} · ${new Intl.DisplayNames([locale],{type:'region'}).of(city.country)}`
}
export const musicURL = (id: CityId) => music[key(id,'mp3')]()

export function skylineLoader(sky: HTMLElement) {
  let request = 0
  return async (city: CityId) => {
    const version = ++request
    async function display(id: CityId): Promise<void> {
      try {
        const url = await pictures[key(id,'png')]()
        if (request !== version) return
        const image = new Image(); image.src = url
        await image.decode()
        if (request === version) sky.style.backgroundImage = `url("${url}")`
      } catch (e) {
        if (request !== version) return
        console.warn(`Cannot display the ${id} skyline`,e)
        if (id !== 'london') await display('london')
      }
    }
    await display(key(city,'png') in pictures ? city : 'london')
  }
}
