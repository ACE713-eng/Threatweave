// Cache the light bloom as small sprites so twinkling stars need only one draw per frame.
function sprite(rgb: string) {
  const image = document.createElement('canvas')
  image.width = image.height = 96
  const context = image.getContext('2d')!
  const glow = context.createRadialGradient(48, 48, 0, 48, 48, 48)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.055, '#f1fbff')
  glow.addColorStop(0.11, `rgba(${rgb},0.84)`)
  glow.addColorStop(0.25, `rgba(${rgb},0.26)`)
  glow.addColorStop(0.56, `rgba(${rgb},0.055)`)
  glow.addColorStop(1, `rgba(${rgb},0)`)
  context.fillStyle = glow
  context.fillRect(0, 0, 96, 96)
  return image
}

const lights = ['53,119,255', '90,187,255', '174,219,255', '255,178,112'].map(sprite)

function layer(canvas: HTMLCanvasElement) {
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
  const context = canvas.getContext('2d')!
  context.scale(ratio, ratio)
  context.globalCompositeOperation = 'lighter'
  return context
}

function flare(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  context.drawImage(lights[0], x - size, y - size, size * 2, size * 2)
  context.drawImage(lights[1], x - size / 2, y - size / 2, size, size)
  context.save()
  context.translate(x, y)
  for (let i = 0; i < 4; i++) {
    const length = size * (i % 2 ? 0.46 : 0.92)
    const ray = context.createLinearGradient(0, 0, 0, length)
    ray.addColorStop(0, '#ffffff')
    ray.addColorStop(1, '#62caff00')
    context.fillStyle = ray
    context.beginPath()
    context.moveTo(-size * 0.027, 0)
    context.lineTo(0, length)
    context.lineTo(size * 0.027, 0)
    context.fill()
    context.rotate(Math.PI / 2)
  }
  context.restore()
}

export function createSky(base: HTMLCanvasElement, foreground: HTMLCanvasElement, workspace: boolean) {
  const background = layer(base)
  const moving = layer(foreground)
  const width = base.clientWidth
  const height = base.clientHeight
  const scale = Math.max(0.58, Math.min(width / 1300, 1.45))
  const peak = height * (workspace ? 0.17 : 0.265)
  const depth = Math.min(height * 0.58, width * 0.32)
  // Reuse the same coordinates on resize and pause so the sky never jumps.
  let seed = 9421
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function normal() {
    return Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random())
  }
  function horizon(t: number) {
    return peak + depth * (0.74 * t ** 2 + 0.26 * t ** 4)
  }

  for (let i = 0; i < width * height / 410; i++) {
    const x = random() * width
    const y = random() * height
    const radius = 0.3 + random() ** 4 * 1.25
    background.globalAlpha = (0.14 + random() * 0.68) * Math.min(1, y / 150)
    background.fillStyle = random() > 0.3 ? '#74aeed' : '#deefff'
    background.fillRect(x, y, radius, radius)
  }

  // A dense blue core, wider spray and faint mottled halo follow the same curved path.
  for (let i = 0; i < width * 22; i++) {
    const t = random() * 2.2 - 1.1
    const distance = Math.abs(t)
    const spread = (12 + 21 * distance) * scale
    const x = width * (1 + t) / 2
    const y = horizon(t) + normal() * spread * (i % 5 ? 1 : 3.3)
    const intensity = 1 - distance * 0.8
    if (i % 37 === 0) {
      const size = scale * (60 + random() * 170)
      background.globalAlpha = 0.024 * intensity
      background.drawImage(lights[0], x - size / 2, y - size / 2, size, size)
    }
    const white = random() > distance * 0.73 + 0.22
    background.fillStyle = white ? '#e0f4ff' : random() > 0.5 ? '#52aaff' : '#355eff'
    background.globalAlpha = (0.2 + random() * 0.8) * intensity
    const radius = (0.38 + random() ** 4 * 1.65) * Math.max(0.8, scale)
    background.fillRect(x, y, radius, radius)
  }

  const stars = Array.from({ length: Math.round(1700 * scale) }, (_, index) => {
    const t = random() * 2.2 - 1.1
    const spread = (index % 3 ? 23 : 102) * scale
    return {
      t, drift: 0.002 + random() * 0.006, offset: normal() * spread,
      phase: random() * 6.28, rate: 0.55 + random() * 1.15,
      size: scale * (5 + random() ** 7 * 34), light: random() < 0.09 ? 3 : Math.floor(random() * 3),
    }
  })
  return (seconds: number) => {
    moving.clearRect(0, 0, width, height)
    for (const star of stars) {
      const t = (star.t + 1.1 + seconds * star.drift) % 2.2 - 1.1
      const wave = Math.sin(star.phase + seconds * star.rate)
      const x = (t + 1) * width / 2
      const y = horizon(t) + star.offset + wave * 3
      moving.globalAlpha = (0.64 + wave * 0.35) * (1 - Math.abs(t) * 0.56)
      moving.drawImage(lights[star.light], x - star.size / 2, y - star.size / 2, star.size, star.size)
    }
    moving.globalAlpha = 0.95
    flare(moving, width / 2, peak - 9 * scale, (65 + 6 * Math.sin(seconds * 1.4)) * scale)
  }
}
