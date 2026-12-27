export type CityId = keyof typeof cities
export const cityZones = {
  london:'Europe/London', copenhagen:'Europe/Copenhagen', paris:'Europe/Paris', rio:'America/Sao_Paulo',
  rome:'Europe/Rome', shanghai:'Asia/Shanghai', tokyo:'Asia/Tokyo', dubai:'Asia/Dubai',
} satisfies Record<CityId,string>
export type Cue = { at: number; special?: string; pattern?: string; color?: string; count?: number; illuminate?: boolean; bell?: boolean; x?: number; y?: number; mega?: boolean }
export interface City {
  id: CityId; name: string; currency: string; country: string; site: string
  specials: { at: number; id: string; name: string }[]
  messages: string[]
  finale: Cue[]
}
export const milestones = [100, 1000, 10000, 50000, 100000, 250000, 500000, 750000, 900000, 1000000]
export const phases = [
  [0, 'The first spark'], [1000, 'The party starts'], [10000, 'Light up the city'],
  [100000, 'Absolute chaos'], [750000, 'The grand finale'],
] as const
const flagNames = { FR:'French flag', BR:'Brazilian flag', IT:'Italian flag', CN:'Chinese flag', JP:'Japanese flag', AE:'Emirati flag' }
const localShells = {
  FR:['Eiffel Tower','Baguette','Arc de Triomphe'], BR:['Carnival mask','Sugarloaf Mountain','Samba drum'],
  IT:['Colosseum','Vespa scooter','Roman aqueduct'], CN:['Oriental Pearl Tower','Shanghai soup dumpling','Festival lantern'],
  JP:['Samurai helmet','Anime heroine','Torii gate'], AE:['Burj Khalifa','Creek dhow','Arabian coffee pot'],
} as const
function destination<const Id extends string>(id: Id, name: string, country: keyof typeof flagNames, currency: string, site: string, color: string, greeting: string) {
  const flag = { at: 500, id: `flag:${country}`, name: flagNames[country] }
  const specials = [
    flag, ...localShells[country].map((name,i) => ({at:[5000,25000,100000][i],id:name,name})),
    { at: 250000, id: `text:${greeting}`, name: greeting },
  ]
  return { id, name, country, currency, site, specials, messages: [],
    finale: [{ at: 10, bell: true, count: 12 }, { at: 12, special:flag.id }, { at: 15, special:localShells[country][0] }, { at: 17, pattern: 'ring', color, count: 8 },
      { at: 21, special: `text:${greeting}` }, { at: 27, pattern: 'multi', color, count: 12 }] }
}
export const cities = {
  london: {
    id: 'london' as const, name: 'London', currency: 'GBP', country: 'GB', site: '01 / THAMES',
    specials: [
      { at: 500, id: 'union', name: 'Union Jack' }, { at: 5000, id: 'bus', name: 'Red Double-Decker' },
      { at: 25000, id: 'crown', name: 'The Royal Crown' }, { at:100000,id:'Elizabeth Tower',name:'Elizabeth Tower' }, { at: 250000, id: 'HAPPY NEW YEAR!', name: 'Happy New Year!' },
    ],
    messages: ['The neighbors are starting to notice.', 'Someone has called the council.', 'London is officially awake.',
      'Big Ben would like a word.', 'The pigeons have evacuated.', 'Your fireworks budget exceeds the NHS tea budget.',
      'The Thames is now 40% glitter.', 'The King has requested an encore.', 'Even the clouds are wearing sunglasses.',
      'Congratulations. You’ve successfully exploded London.'],
    finale: [{ at: 10, bell: true, count: 12 }, { at: 12, special: 'union' }, { at: 16, special: 'crown' },
      { at: 20, pattern: 'willow', color: '#ffce69', count: 7 }, { at: 23, special: 'HAPPY NEW YEAR!' }, { at: 28, pattern: 'multi', count: 14 }],
  },
  copenhagen: {
    id: 'copenhagen' as const, name: 'Copenhagen', currency: 'DKK', country: 'DK', site: '02 / NYHAVN',
    specials: [
      { at: 500, id: 'danish', name: 'Dannebrog' }, { at: 5000, id: 'mermaid', name: 'The Little Mermaid' },
      { at: 25000, id: 'ship', name: 'Viking Invasion' }, { at:100000,id:'Danish royal crown',name:'Danish royal crown' }, { at: 250000, id: 'GODT NYTÅR!', name: 'Godt Nytår!' },
    ],
    messages: ['Someone dropped their æbleskiver.', 'The cyclists are mildly annoyed.', 'Even the Little Mermaid is watching.',
      'Tivoli wants to hire you.', 'The entire city is now hygge-certified.', 'The Vikings have returned. For the fireworks.',
      'Someone has complained about the noise. Very politely.', 'Denmark has officially run out of sparklers.',
      'Even Sweden can see this.', 'Godt nytår! The sky belongs to Denmark now.'],
    finale: [{ at: 10, bell: true, illuminate: true, count: 12 }, { at: 12, special: 'ship' }, { at: 16, special: 'danish' },
      { at: 20, pattern: 'ring', color: '#ff404d', count: 4 }, { at: 20.4, pattern: 'starburst', color: '#fff6ed', count: 4 },
      { at: 23, special: 'GODT NYTÅR!' }, { at: 28, pattern: 'multi', color: '#ffd063', count: 14 }],
  },
  paris: destination('paris', 'Paris', 'FR', 'EUR', '03 / SEINE', '#89b6ff', 'Bonne année !'),
  rio: destination('rio', 'Rio de Janeiro', 'BR', 'BRL', '04 / COPACABANA', '#ffda71', 'Feliz Ano Novo!'),
  rome: destination('rome', 'Rome', 'IT', 'EUR', '05 / ROMA', '#92ffbf', 'Buon anno!'),
  shanghai: destination('shanghai', 'Shanghai', 'CN', 'CNY', '06 / HUANGPU', '#ff8478', '新年快乐！'),
  tokyo: destination('tokyo', 'Tokyo', 'JP', 'JPY', '07 / TOKYO', '#ffa5cf', 'あけましておめでとう！'),
  dubai: destination('dubai', 'Dubai', 'AE', 'AED', '08 / DUBAI', '#ffd487', 'عام سعيد!'),
}
export const isCityId = (v: unknown): v is CityId => typeof v === 'string' && Object.hasOwn(cities, v)
