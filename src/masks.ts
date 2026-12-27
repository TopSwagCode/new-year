// Coordinates are in mask units; the renderer scales one constellation to fit the sky.
import { landmarks } from './landmarks.ts'
type Dot = readonly [number, number, string]
export type Mask = { width: number; height: number; dots: Dot[]; text: boolean }

const red = '#ff566d', pearl = '#fff2df', blue = '#649bff', gold = '#ffd37a'
const aqua = '#70f4db', lilac = '#cca5ff'

function shape(id: string): Mask {
  const dots: Dot[] = []
  function line(color: string, ...coords: number[]) {
    for (let i = 2; i < coords.length; i += 2) {
      const x = coords[i - 2], y = coords[i - 1]
      const dx = coords[i] - x, dy = coords[i + 1] - y
      const steps = Math.ceil(Math.hypot(dx, dy) / 2.5)
      for (let j = 0; j < steps; j++) dots.push([x + dx * j / steps, y + dy * j / steps, color])
    }
    dots.push([coords.at(-2)!, coords.at(-1)!, color])
  }
  function ellipse(color: string, x: number, y: number, rx: number, ry: number) {
    const n = Math.ceil(Math.PI * (rx + ry) / 2.5)
    for (let j = 0; j < n; j++) {
      const a = 2 * Math.PI * j / n
      dots.push([x + rx * Math.cos(a), y + ry * Math.sin(a), color])
    }
  }
  if (Object.hasOwn(landmarks,id)) landmarks[id](line,ellipse)
  else if (id === 'bus') {
    line(red, 7,47, 7,13, 10,8, 84,8, 91,12, 93,27, 95,31, 95,47, 87,47)
    line(red, 72,47, 32,47); line(red, 16,47, 7,47)
    line(red, 7,27, 92,27); line(gold, 8,30, 92,30)
    for (const x of [13,30,47,64,81]) {
      line(pearl, x,14, x+8,14, x+9,22, x,22, x,14)
    }
    for (const x of [15,33,51]) line(pearl, x,34, x+10,34, x+10,40, x,40, x,34)
    line(pearl, 84,44, 84,34, 91,34)
    ellipse(gold,24,47,6,6); ellipse(gold,80,47,6,6)
  } else if (id === 'crown') {
    line(gold, 13,13, 32,29, 50,6, 68,29, 87,13, 78,47, 22,47, 13,13)
    line(gold, 21,41, 79,41); line(pearl, 49,5, 51,5)
    for (const x of [32,50,68]) line(x === 50 ? red : aqua, x-3,35, x,32, x+3,35, x,38, x-3,35)
    for (const [x,y] of [[13,11],[50,4],[87,11]]) ellipse(pearl,x,y,2.5,2.5)
  } else if (id === 'ship') {
    line(gold, 6,37, 21,40, 92,36, 78,48, 28,51, 14,45, 6,37)
    line(pearl, 46,38, 46,5, 59,9, 46,11)
    line(red, 42,12, 42,34, 16,36, 29,25, 42,12)
    line(pearl, 51,12, 53,33, 81,32, 66,23, 51,12)
    line(aqua, 5,53, 17,51, 29,55, 43,52, 55,55, 69,51, 80,53, 94,50)
  } else if (id === 'mermaid') {
    // The seated silhouette: flowing hair, folded arm and a forked tail on a rock.
    line(gold, 59,17, 61,10, 59,5, 53,3, 47,5, 44,12, 39,16, 39,20, 45,18, 49,13)
    line(pearl, 58,8, 59,12, 61,14, 58,15, 57,18, 53,18, 53,21)
    line(pearl, 48,16, 45,22, 44,29, 48,33, 55,34, 61,29, 63,25, 60,24, 54,29, 49,27)
    line(aqua, 47,31, 43,34, 42,39, 47,42, 55,42, 62,45, 65,51, 69,54,
      70,48, 76,51, 73,44, 69,42, 64,42, 60,38, 51,34)
    line(lilac, 24,52, 32,43, 42,40, 48,44, 55,44, 61,49, 62,53, 24,52)
    line(aqua, 14,55, 27,54, 42,56, 57,55, 69,57, 84,54)
  } else if (id.startsWith('flag:')) {
    const green = '#65ef9a', charcoal = '#67738a'
    for (let y=0; y<=54; y+=3) for (let x=0; x<=90; x+=3) {
      let ink: string
      switch (id) {
        case 'flag:FR': case 'flag:IT': ink = x<30 ? (id==='flag:FR' ? blue : green) : x<60 ? pearl : red; break
        case 'flag:JP': ink = Math.hypot(x-45,y-27)<16 ? red : pearl; break
        case 'flag:AE': ink = x<23 ? red : y<18 ? green : y<36 ? pearl : charcoal; break
        case 'flag:BR':
          ink = Math.hypot(x-45,y-27)<13 ? (Math.abs(y-26-(x-45)*.35)<1.7 ? pearl : blue) :
            Math.abs(x-45)/39+Math.abs(y-27)/23<=1 ? gold : green
          break
        case 'flag:CN': ink = red; break
        default: throw new Error(`Unknown flag shell: ${id}`)
      }
      dots.push([x+5,y+2,ink])
    }
    if (id==='flag:CN') {
      for (const [cx,cy,r,angle] of [[20,15,8,0],[32,6,3,.4],[37,11,3,.1],[37,18,3,.45],[32,24,3,.2]]) {
        const points: number[] = []
        for (let i=0;i<=10;i++) {
          const a=i*Math.PI/5-Math.PI/2+angle, radius=i%2 ? r*.4 : r
          points.push(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius)
        }
        line(gold,...points)
      }
    }
  } else {
    for (let y = 0; y <= 52; y += 4) for (let x = 0; x <= 92; x += 4) {
      const diag = Math.min(Math.abs(y - x*52/92), Math.abs(y - 52 + x*52/92))
      const color = id === 'danish'
        ? Math.abs(x-32) <= 4 || Math.abs(y-26) <= 4 ? pearl : red
        : Math.abs(x-46) <= 5 || Math.abs(y-26) <= 4 ? red
        : Math.abs(x-46) <= 9 || Math.abs(y-26) <= 8 ? pearl
        : diag < 1.8 ? red : diag < 5.5 ? pearl : blue
      dots.push([4+x, 2+y, color])
    }
  }
  return { width: 100, height: 58, dots, text: false }
}

// One byte per five-dot row. Å gets its own ring above the cap line.
const font: Record<string, number[]> = {
  H:[17,17,17,31,17,17,17], A:[14,17,17,31,17,17,17], P:[30,17,17,30,16,16,16],
  Y:[17,17,10,4,4,4,4], N:[17,25,25,21,19,19,17], E:[31,16,16,30,16,16,31],
  W:[17,17,17,21,21,27,17], R:[30,17,17,30,20,18,17], '!':[4,4,4,4,4,0,4],
  G:[14,17,16,23,17,17,14], O:[14,17,17,17,17,17,14], D:[30,17,17,17,17,17,30],
  T:[31,4,4,4,4,4,4],
}
function greeting(s: string): Mask {
  const dots: Dot[] = []
  for (let k=0; k<s.length; k++) {
    const ch = s[k], rows = font[ch === 'Å' ? 'A' : ch]
    if (!rows) continue
    if (ch === 'Å') for (const [u,v] of [[2,0],[1,1],[3,1],[2,2]]) dots.push([6*k+u,v,gold])
    for (let y=0; y<7; y++) for (let x=0; x<5; x++) {
      if (rows[y] & (16 >> x)) dots.push([k*6+x,y+3,y >= 5 ? gold : pearl])
    }
  }
  return {width:s.length*6-1,height:11,dots,text:true}
}
const masks = new Map<string, Mask>()
for (const id of [...Object.keys(landmarks),'bus','crown','union','mermaid','ship','danish','flag:FR','flag:BR','flag:IT','flag:CN','flag:JP','flag:AE']) masks.set(id,shape(id))
for (const text of ['HAPPY NEW YEAR!','GODT NYTÅR!']) masks.set(text,greeting(text))
export function maskFor(id?: string) {
  if (!id) return
  if (id.startsWith('text:') && !masks.has(id)) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Canvas 2D required for greeting fireworks.')
    const text = id.slice(5)
    ctx.font = 'bold 24px sans-serif'
    canvas.width = Math.ceil(ctx.measureText(text).width) + 8; canvas.height = 40
    ctx.font = 'bold 24px sans-serif'; ctx.fillStyle = 'white'; ctx.textAlign = 'center'
    ctx.fillText(text, canvas.width / 2, 28)
    const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data, dots: Dot[] = []
    for (let y=0;y<canvas.height;y+=2) for (let x=0;x<canvas.width;x+=2)
      if (pixels[(y*canvas.width+x)*4+3] > 80) dots.push([x,y,y>23 ? gold : pearl])
    masks.set(id,{width:canvas.width,height:canvas.height,dots,text:true})
  }
  return masks.get(id)
}
