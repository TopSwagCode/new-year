import { maskFor, type Mask } from './masks.ts'
import { shellPalette } from './shell-colors.ts'

export type Visual = {
  count?: number; radius?: number; sparkles?: number; trails?: number; rainbowLevel?: number
  double?: boolean; gold?: boolean; chain?: boolean; mega?: boolean; progress?: number
  pattern?: string; special?: string; color?: string
}

const TAU = Math.PI * 2
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const value = (n: number | undefined, fallback: number) => n !== undefined && Number.isFinite(n) ? n : fallback
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const pearl = '#fff3d1'
const MAX_ROCKETS = 28, MAX_SPARKS = 1600

type Rocket = {
  x: number; y: number; start: number; startY:number; hops:number; bend: number; age: number; duration: number
  ink: string; palette: readonly string[]; options: Visual; mask?: Mask
}
type Spark = {
  x: number; y: number; vx: number; vy: number; age: number; life: number; g: number
  ink: string; tail: number; crackle: boolean; spin: number; glitter:boolean
}
type Formation = { mask: Mask; x: number; y: number; age: number }

// Dense active prefix, constant-time removal, and no per-spark allocation once warmed up.
function pool<T>(limit: number, make: () => T) {
  const items: T[] = []
  return {
    items, count: 0,
    take() {
      if (this.count >= limit) return
      const i = this.count++
      return items[i] ?? (items[i] = make())
    },
    release(i: number) {
      const last = --this.count
      const retired = items[i]
      items[i] = items[last]; items[last] = retired
    },
  }
}

export function createSky(canvas: HTMLCanvasElement, onBurst: (large: boolean) => void) {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This game requires a browser with Canvas 2D support.')
  const ctx = context
  let w = 1, h = 1, last = 0, frame = 0, frameTime = 16
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const rockets = pool<Rocket>(MAX_ROCKETS, () => ({
    x:0,y:0,start:0,startY:1,hops:0,bend:0,age:0,duration:1,ink:pearl,palette:[pearl],options:{},
  }))
  const sparks = pool<Spark>(MAX_SPARKS, () => ({
    x:0,y:0,vx:0,vy:0,age:0,life:1,g:0,ink:pearl,tail:0,crackle:false,spin:0,glitter:false,
  }))
  // Independent slots keep a greeting legible even at full traffic.
  const formations: (Formation | null)[] = [null,null]
  function resize() {
    w = Math.max(1,canvas.clientWidth); h = Math.max(1,canvas.clientHeight)
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3200000/(w*h)))
    canvas.width = Math.round(w*scale); canvas.height = Math.round(h*scale)
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.lineCap = 'round'
  }
  resize()
  new ResizeObserver(resize).observe(canvas)

  function quality(progress = 0) {
    const stage = progress >= 100000 ? .58 : progress >= 10000 ? .76 : progress >= 1000 ? .9 : 1
    return motion.matches ? .22 : stage * clamp(22/frameTime,.4,1)
  }
  function burst(r: Rocket) {
    const o = r.options, pattern = o.pattern ?? 'classic'
    const q = quality(o.progress)
    const rad = clamp(value(o.radius,1),.45,3)
    const size = Math.min(w*.27,h*.34,126) * Math.sqrt(rad) * (o.mega ? 1.48 : 1) * (motion.matches ? .4 : 1)
    const split = o.double || pattern === 'double'
    const large = Boolean(r.mask || o.mega || rad >= 1.6 || split || pattern === 'multi')
    if (r.mask) {
      const slot=r.mask.text ? 1 : 0, active=formations[slot]
      if (!active || active.mask!==r.mask || active.age>(r.mask.text ? 3.01 : 1.81)) {
        formations[slot]={mask:r.mask,x:r.x,y:r.y,age:0}
      }
    }
    const busy = 1 / (1 + rockets.count*.035 + sparks.count*.00045)
    const n = Math.max(0,Math.floor(Math.min(
      (MAX_SPARKS-(o.mega || r.mask ? 0 : 160))*q - sparks.count, (r.mask ? 38 : 74 + 8*clamp(value(o.sparkles,0),0,12)) *
      (large ? 1.45 : 1) * q * busy,
    )))
    const offset = random(0,TAU), trails = clamp(value(o.trails,0),0,12)
    for (let i=0; i<n; i++) {
      const s = sparks.take()!
      const t = i/n, a = t*TAU + offset
      let angle = a, speed = size * random(.35,1.25), x = r.x*w, y = r.y*h
      let life = random(.78,1.45), g = 59, wait = 0, spin = 0
      let vx = 0, vy = 0
      switch (pattern) {
        case 'palm': angle = -Math.PI*(.08+.84*(i%7)/6)+random(-.02,.02);speed=size*random(.7,1.55);g=112;life=1.8;break
        case 'waterfall': x+=(t-.5)*size*1.4;angle=Math.PI*.5+random(-.12,.12);speed=size*random(.08,.48);g=76;life=random(1.4,2.3);wait=t*.3;break
        case 'chrysanthemum': angle=offset+Math.floor(t*19)*TAU/19;speed=size*(i%3+1)*.4;g=34;life=1.5;break
        case 'glitter': life=random(1.75,2.45);speed*=.85;g=38;break
        case 'starburst': angle = offset + Math.floor(t*12)*TAU/12 + random(-.014,.014); speed *= 1.35; break
        case 'willow': speed = size*random(.8,1.15); g = 118; life = random(1.45,2.05); break
        case 'ring': speed = size*random(.98,1.03); g = 18; life = random(1.15,1.35); break
        case 'double': speed = size*(i%2 ? 1.12 : .59); g = 22; break
        case 'crackling': life = random(.85,1.65); break
        case 'heart': {
          const b = t*TAU
          vx = size * Math.sin(b)**3
          vy = -size*(13*Math.cos(b)-5*Math.cos(2*b)-2*Math.cos(3*b)-Math.cos(4*b))/16
          g = 15; life = 1.4; break
        }
        case 'spiral': angle = offset + t*TAU*2.6; speed = size*(.12+1.2*t); spin=.86; g=15; break
        case 'multi': {
          const group = i%3, b = offset+group*TAU/3
          x += Math.cos(b)*size*.34; y += Math.sin(b)*size*.34; wait=group*.11
          speed*=.68; break
        }
      }
      if (pattern !== 'heart') { vx=speed*Math.cos(angle); vy=speed*Math.sin(angle) }
      if (split && i%2 === 0) {
        wait+=.18
        if (pattern !== 'double') {vx*=.6;vy*=.6}
      }
      if (o.chain && i%4===1) { x+=vx*.5; y+=vy*.5; vx*=.38;vy*=.38;wait+=.42 }
      const ink = r.palette.length === 2 ? r.palette[i%3===0 ? 1 : 0] : r.palette[Math.floor(t*r.palette.length)]
      s.x=x; s.y=y; s.vx=vx; s.vy=vy; s.g=g; s.age=-wait; s.life=life
      s.ink=ink; s.tail=clamp((pattern==='willow' ? .13 : .058)+trails*.014,.045,.22)
      s.spin=spin; s.crackle=!motion.matches && (pattern==='crackling' || (!!o.sparkles && i%6===0))
      s.glitter=pattern==='glitter'
    }
    onBurst(large)
  }

  // Paths are shared across particles of the same ink and brightness tier.
  const batches = Array.from({length:4}, () => new Map<string,Path2D>())
  function drawSparks(dt: number) {
    const drag = Math.exp(-.78*dt)
    for (let i=sparks.count-1; i>=0; i--) {
      const s = sparks.items[i]
      s.age+=dt
      if (s.age>=s.life) { sparks.release(i); continue }
      if (s.age<0) continue
      if (s.spin) { const old = s.vx; s.vx-=s.vy*s.spin*dt; s.vy+=old*s.spin*dt }
      s.vx*=drag; s.vy=s.vy*drag+s.g*dt; s.x+=s.vx*dt; s.y+=s.vy*dt
      const t=s.age/s.life
      const bin=Math.min(3,Math.floor(4*(1-t)**.72))
      const batch=batches[bin]
      if (s.glitter && t>.32) {
        const glow = (1+Math.sin(s.age*8+i*2.3))*.5
        if (!motion.matches && glow < .58) continue
        let star=batch.get(pearl)
        if (!star) {star=new Path2D();batch.set(pearl,star)}
        const d=motion.matches ? 1 : 1+glow*2
        star.moveTo(s.x-d,s.y);star.lineTo(s.x+d,s.y);star.moveTo(s.x,s.y-d);star.lineTo(s.x,s.y+d)
        continue
      }
      let p=batch.get(s.ink)
      if (!p) { p=new Path2D(); batch.set(s.ink,p) }
      p.moveTo(s.x-s.vx*s.tail,s.y-s.vy*s.tail); p.lineTo(s.x,s.y)
      if (s.crackle && t>.33 && Math.sin(i*2.4+s.age*33)>.72) {
        p.moveTo(s.x-2.6,s.y); p.lineTo(s.x+2.6,s.y)
        p.moveTo(s.x,s.y-2.6); p.lineTo(s.x,s.y+2.6)
      }
    }
    for (let b=0;b<4;b++) {
      for (const [ink,path] of batches[b]) {
        ctx.strokeStyle=ink; ctx.globalAlpha=(b+1)*.23; ctx.lineWidth=1.1+b*.36; ctx.stroke(path)
        if (b===3 && sparks.count<650) {ctx.globalAlpha=.09;ctx.lineWidth=5.2;ctx.stroke(path)}
      }
      batches[b].clear()
    }
    ctx.globalAlpha=1
  }
  const cached = new Map<Mask,Map<string,Path2D>>()
  function drawFormation(f: Formation) {
    const m=f.mask, enter=motion.matches ? 0 : .46, hold=m.text ? 2.55 : 1.35
    const fade=clamp((f.age-enter-hold)/.75,0,1)
    if (fade===1) return false
    const fit=Math.min(w*(m.text ? .87 : .46)/m.width,h*.44/m.height,m.text ? 8.8 : 3.0)
    const cx=clamp(f.x*w, m.width*fit*.52,w-m.width*fit*.52)
    const cy=clamp(f.y*h, m.height*fit*.58,h-m.height*fit*.58)
    const grow=enter ? 1-(1-clamp(f.age/enter,0,1))**3 : 1
    const scale=fit*(.03+.97*grow)
    let paths=cached.get(m)
    if (!paths) {
      paths=new Map(); cached.set(m,paths)
      for (const [x,y,ink] of m.dots) {
        let p=paths.get(ink)
        if (!p) {p=new Path2D();paths.set(ink,p)}
        const radius=m.text ? .34 : .88
        p.moveTo(x+radius,y);p.arc(x,y,radius,0,TAU)
      }
    }
    ctx.save()
    ctx.translate(cx,cy+(motion.matches ? 0 : fade*fade*14))
    ctx.scale(scale,scale); ctx.translate(-m.width/2,-m.height/2)
    for (const [ink,p] of paths) {
      ctx.fillStyle=ink;ctx.strokeStyle=ink
      ctx.globalAlpha=.24*grow*(1-fade);ctx.lineWidth=m.text ? .42 : 1.2;ctx.stroke(p)
      ctx.globalAlpha=grow*(1-fade);ctx.fill(p)
    }
    ctx.restore()
    return true
  }

  function draw(now: number) {
    const elapsed=clamp(now-last,0,100)
    const dt=elapsed/1000
    frameTime=frameTime*.94+elapsed*.06;last=now
    ctx.clearRect(0,0,w,h); ctx.globalCompositeOperation='lighter'
    for (let i=rockets.count-1; i>=0; i--) {
      const r=rockets.items[i];r.age+=dt
      if (r.age<0) continue
      const t=clamp(r.age/r.duration,0,1), u=Math.max(0,t-.075-clamp(value(r.options.trails,0),0,8)*.009)
      const x=w*(r.start+(r.x-r.start)*t+Math.sin(Math.PI*t)*r.bend)
      const y=h*(r.y+(r.startY-r.y)*(1-t)**1.65)
      if (!motion.matches) {
        ctx.beginPath()
        ctx.moveTo(w*(r.start+(r.x-r.start)*u+Math.sin(Math.PI*u)*r.bend),h*(r.y+(r.startY-r.y)*(1-u)**1.65))
        ctx.lineTo(x,y);ctx.strokeStyle=r.ink
        ctx.globalAlpha=.18;ctx.lineWidth=4.6;ctx.stroke()
        ctx.globalAlpha=.96;ctx.lineWidth=1.4;ctx.stroke()
        ctx.fillStyle=pearl;ctx.fillRect(x-1.4,y-1.4,2.8,2.8);ctx.globalAlpha=1
      }
      if (t===1) {
        burst(r)
        if (!r.hops) rockets.release(i)
        else {
          r.hops--;r.start=r.x;r.startY=r.y;r.age=0;r.duration=.36
          r.x=clamp(r.x+(r.x>.5 ? -1 : 1)*random(.065,.16),.05,.95)
          r.y=clamp(r.y+(r.y<.18 ? .1 : -.07),.05,.87)
          r.ink=r.palette[r.hops%r.palette.length]
        }
      }
    }
    drawSparks(dt)
    for (let i=0;i<formations.length;i++) {
      const f=formations[i]
      if (f) { f.age+=dt;if (!drawFormation(f)) formations[i]=null }
    }
    frame=rockets.count || sparks.count || formations.some(Boolean) ? requestAnimationFrame(draw) : 0
  }
  return {
    launch(x: number,y: number,options: Visual) {
      const mask=maskFor(options.special)
      const q=quality(options.progress)
      const limit=Math.max(2,Math.floor((MAX_ROCKETS-2)*q))
      // Reserve launch slots for signatures; there is never a backlog to replay.
      const wanted=Math.floor(clamp(value(options.count,1),0,MAX_ROCKETS))
      const battery=options.pattern==='salvo' || options.pattern==='zipper'
      const n=mask || (options.mega && !battery) ? Number(wanted>0) : Math.min(battery && wanted ? 6 : wanted,Math.max(0,limit-rockets.count),Math.ceil(9*q))
      const origin=clamp(x,.05,.95)
      const volleyPalette=battery && n ? shellPalette(options) : undefined
      for (let i=0;i<n;i++) {
        let r=rockets.take()
        if (!r && (mask || options.mega)) {
          r=rockets.items.find(v=>!v.mask && !v.options.mega)
          if (!r && mask) r=rockets.items.find(v=>!v.mask || (mask.text && !v.mask.text))
        }
        if (!r) break
        r.x=clamp(value(x,.5)+(battery ? (i-(n-1)*.5)*.045 : i ? random(-.09,.09) : 0),.02,.98)
        r.y=clamp(value(y,.35)+(i ? random(-.05,.05) : 0),.02,.97)
        r.start=battery ? origin : clamp(r.x+random(-.18,.18),.04,.96)
        r.startY=1;r.hops=options.pattern==='relay' ? (motion.matches ? 1 : 3) : 0
        r.bend=random(-.04,.04);r.age=options.pattern==='zipper' ? -i*.12 : 0;r.duration=motion.matches ? .04 : battery ? .6 : random(.46,.76)
        r.palette=volleyPalette ?? shellPalette(options)
        r.ink=r.palette[i%r.palette.length]
        r.options=options;r.mask=mask
      }
      if (!frame && rockets.count) { last=performance.now();frame=requestAnimationFrame(draw) }
    },
    clear() {
      cancelAnimationFrame(frame);frame=0;frameTime=16
      rockets.count=sparks.count=0;formations.fill(null);ctx.clearRect(0,0,w,h)
    },
  }
}
