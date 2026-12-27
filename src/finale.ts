import type { City, Cue } from './cities.ts'

export function scoreFinale(city: City, goalLabel: string): Cue[] {
  const cues: Cue[] = [...city.finale]
  const accent = city.finale.find(c => c.color)?.color ?? '#ffd377'
  const pearl = '#fff3d1', gold = '#ffcf78'
  function wings(at: number, x: number, y: number, pattern: string, color: string, mega = false) {
    for (const side of [x, 1-x]) cues.push({ at, x:side, y, pattern, color, count:1, mega })
  }

  // Twin points of light climb inward, leaving the center clear for midnight.
  for (let i=0; i<5; i++) wings(.4+2*i, .1+.065*i, .58-.085*i, i<3 ? 'ring' : 'glitter', i%2 ? accent : pearl)
  wings(10,.18,.55,'salvo',accent)
  wings(18,.15,.48,'palm',pearl)
  wings(25.5,.17,.52,'waterfall',accent)

  const encore = 30
  const missing = city.specials.filter(s => !city.finale.some(c => c.special === s.id))
  missing.forEach((s,i) => {
    cues.push({at:encore+3.5*i,special:s.id})
    wings(encore+3.5*i+.8,.12,.52,'glitter',i%2 ? pearl : accent)
  })
  const rise = encore + 3.5*missing.length
  for (let i=0; i<7; i++)
    wings(rise+i*.48,.08+i*.056,.56-i*.053,'chrysanthemum',i%2 ? gold : accent)
  wings(rise+4,.17,.45,'zipper',accent)
  wings(rise+5.4,.3,.28,'willow',gold,true)
  cues.push({at:rise+7.5, special:`text:${goalLabel}`, illuminate:true, bell:true})
  wings(rise+8.4,.12,.54,'waterfall',gold,true)
  return cues.sort((a,b) => a.at-b.at)
}
