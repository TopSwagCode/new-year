type Category = 'Click' | 'Automation' | 'Visual'
function upgrade(category: Category, name: string, mark: string, effect: string, price: number,
  growth: number, max: number, unlock: number, step: number) {
  return { category, name, mark, effect, price, growth, max, unlock, step }
}

export const upgrades = {
  power: upgrade('Click', 'Click Power', '↑', '+1 income per manual rocket', 5, 3.5, 7, 0, 1),
  multi: upgrade('Click', 'Multi Launch', '↗', '+1 rocket per click', 35, 4, 7, 12, 1),
  rapid: upgrade('Click', 'Rapid Fire', '»', 'Hold to fire; each level launches faster', 300, 6, 3, 450, 0.1),
  barrage: upgrade('Click', 'Click Barrage', '≋', '+1 extra volley every tenth click', 1_200, 4, 4, 2_000, 1),
  lucky: upgrade('Click', 'Lucky Launch', '★', '+3% chance of a triple-paying bonus rocket', 1_800, 3.4, 5, 4_000, 0.03),
  auto: upgrade('Automation', 'Auto Launcher', '↟', '+0.5 rockets/sec', 55, 1.65, 14, 120, 0.5),
  battery: upgrade('Automation', 'Rocket Battery', '⋮', '+6 rockets/sec in synchronized salvos', 400, 1.75, 12, 1_000, 6),
  factory: upgrade('Automation', 'Rocket Factory', '⚙', '+40 rockets/sec', 1_800, 1.65, 12, 10_000, 40),
  corp: upgrade('Automation', 'Firework Corporation', '◆', '+200 rockets/sec', 12_000, 1.6, 14, 100_000, 200),
  network: upgrade('Automation', 'Global Firework Network', '◎', '+700 rockets/sec', 60_000, 1.55, 12, 500_000, 700),
  radius: upgrade('Visual', 'Bigger Bang', '✴', '+30% base burst radius', 8, 3, 4, 0, 0.3),
  sparkles: upgrade('Visual', 'Extra Sparkles', '✧', 'Denser showers of sparks', 80, 3, 4, 75, 1),
  trails: upgrade('Visual', 'Longer Trails', '☄', 'Longer-lived rocket trails', 220, 3, 4, 600, 1),
  rainbow: upgrade('Visual', 'Rainbow Powder', '◉', 'Add colors to the burst palette', 650, 4, 3, 1_600, 1),
  double: upgrade('Visual', 'Double Explosion', '✷', 'More frequent secondary bursts', 2_500, 3, 3, 8_000, 1),
  gold: upgrade('Visual', 'Golden Fireworks', '✦', 'Golden bursts; double income on all rockets', 30_000, 2, 1, 40_000, 1),
  chain: upgrade('Visual', 'Chain Reaction', '⁂', 'Branching cascades of explosions', 8_000, 3, 3, 25_000, 1),
  mega: upgrade('Visual', 'Mega Fireworks', '✹', 'Enormous showpiece bursts', 75_000, 3, 3, 750_000, 1),
} as const
export type Upgrade = keyof typeof upgrades
export const ids = Object.keys(upgrades) as Upgrade[]
