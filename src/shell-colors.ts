const spectrum = ['#ff7888','#ffb575','#ffe591','#94ffc9','#64d7ff','#8fa6ff','#d79dff','#ff90c7']
const solids = spectrum.map(ink => [ink])
const pairs = [[spectrum[0],spectrum[2]],[spectrum[4],spectrum[6]],[spectrum[3],spectrum[4]],[spectrum[7],spectrum[5]]]
const golden = ['#ffc56c','#fff3d1']

export function shellPalette(options: {color?:string; gold?:boolean; pattern?:string; rainbowLevel?:number}, roll = Math.random): readonly string[] {
  if (options.color) return [options.color]
  if (options.gold || options.pattern === 'willow') return golden
  const rainbowChance = .05 * Math.min(3, Math.max(0, options.rainbowLevel ?? 0))
  const choice = roll()
  if (choice < rainbowChance) return spectrum
  const pool = choice < rainbowChance + .25 ? pairs : solids
  return pool[Math.floor(roll() * pool.length)]
}
