const boundaries = new Map<string, number>()
const years = new Map<string, Intl.DateTimeFormat>()

function startOfYear(year: number, zone: string, formatter: Intl.DateTimeFormat) {
  const key = `${zone}:${year}`, cached = boundaries.get(key)
  if (cached !== undefined) return cached
  // Locate the first second of the new calendar year in this zone. Its offset
  // at midnight need not match its offset today (daylight saving).
  const jan1 = Date.UTC(year,0,1)/1000
  let lo = jan1-86400, hi = jan1+86400
  while (hi-lo>1) {
    const mid = Math.floor((lo+hi)/2)
    if (Number(formatter.format(mid*1000)) < year) lo=mid
    else hi=mid
  }
  boundaries.set(key,hi*1000)
  return hi*1000
}

export function secondsToNewYear(now: Date, zone?: string) {
  let year = now.getFullYear()
  let boundary = (y: number) => new Date(y,0,1).getTime()
  if (zone) {
    const formatter = years.get(zone) ?? new Intl.DateTimeFormat('en-US',{year:'numeric',timeZone:zone})
    years.set(zone,formatter)
    year = Number(formatter.format(now))
    boundary = y => startOfYear(y,zone,formatter)
  }
  return now.getTime()-boundary(year)<60000 ? 0 : Math.ceil((boundary(year+1)-now.getTime())/1000)
}
