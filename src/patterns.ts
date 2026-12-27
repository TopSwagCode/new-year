export const patterns = [
  { id: 'classic', at: 0 }, { id: 'glitter', at: 50 }, { id: 'salvo', at: 150 },
  { id: 'ring', at: 300 }, { id: 'zipper', at: 750 }, { id: 'starburst', at: 1000 },
  { id: 'palm', at: 1500 }, { id: 'relay', at: 2000 },
  { id: 'willow', at: 3000 }, { id: 'crackling', at: 6500 }, { id: 'multi', at: 10000 },
  { id: 'waterfall', at: 15000 }, { id: 'double', at: 18000 }, { id: 'chrysanthemum', at: 20000 },
  { id: 'heart', at: 50000 }, { id: 'spiral', at: 100000 },
] as const
export const patternName = (id:string) => id[0].toUpperCase()+id.slice(1)
export function choosePattern(launched: number) {
  const available = patterns.filter(p => p.at <= launched)
  return available[Math.floor(Math.random() * available.length)].id
}
