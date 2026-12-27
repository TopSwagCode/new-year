import type { Upgrade } from './economy.ts'

// All emblems use the same 24-unit drawing grid and rounded stroke.
export const upgradePaths: Record<Upgrade,string> = {
  power:'M12 20V4m-7 7 7-7 7 7',
  multi:'M4 19 18 5M9 5h9v9M6 11l-3 3m10 4-3 3',
  rapid:'m4 5 7 7-7 7m9-14 7 7-7 7',
  barrage:'M3 7h14M7 12h14M3 17h14',
  lucky:'m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z',
  auto:'M8 19V9l4-5 4 5v10Zm0-5h8M5 20h14',
  battery:'M4 6h4v12H4zm6 0h4v12h-4zm6 0h4v12h-4z',
  factory:'M3 20V9l6 3V8l6 4V4h4l2 16ZM7 16h1m4 0h1m4 0h1',
  corp:'M5 20h14M7 20V4h10v16M10 8h4m-4 4h4m-4 4h4',
  network:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
  radius:'M12 3v5m0 8v5M3 12h5m8 0h5M5.5 5.5 9 9m6 6 3.5 3.5m0-13L15 9m-6 6-3.5 3.5',
  sparkles:'m10 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm8 10 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
  trails:'M13 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM3 17l7-7m-4 11 8-8m-2 8 6-6',
  rainbow:'M3 17a9 9 0 1 1 18 0m-15 0a6 6 0 1 1 12 0m-9 0a3 3 0 1 1 6 0',
  double:'M9 6a6 6 0 1 0 0 12A6 6 0 1 0 9 6Zm6 0a6 6 0 1 0 0 12 6 6 0 1 0 0-12Z',
  gold:'m12 3 8 9-8 9-8-9Zm-8 9h16',
  chain:'m9 15 6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',
  mega:'m12 2 2 7 7-3-4 6 5 3-8 1-2 6-2-6-8-1 5-3-4-6 7 3Z',
}
