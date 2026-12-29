// 所有图形由本地路径、渐变与固定种子的画布笔触构成。
const $ = (id) => document.getElementById(id)
const icons = {
  match:
    'M8 4a4 4 0 1 0 .01 8A4 4 0 0 0 8 4ZM1.5 20v-1c0-3 3-4.5 6.5-4.5 1.2 0 2.4.2 3.3.6M17.5 10v2m-4 2q0-2 2-2h4q2 0 2 2v4q0 2-2 2h-4q-2 0-2-2ZM16 16v.2m3-.2v.2',
  book: 'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9l4 .5M15 9.5l4-.5',
  volume: 'M11 4 6 9H3v6h3l5 5ZM15 9q3 3 0 6m3-9q6 6 0 12',
  mute: 'M11 4 6 9H3v6h3l5 5ZM16 9l6 6m0-6-6 6',
  help: 'M12 2.5a9.5 9.5 0 1 0 .01 0M9 9a3 3 0 1 1 4.2 2.8q-1.2.5-1.2 2M12 17v.1',
  scroll:
    'M4 7V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2h-4m0-1v13q0 2-2 2H4q-2 0-2-2v-2h11v2q0 2 2 2M4 7v10M8 8h5m-5 4h5M17 6q0-3 2-3',
  undo: 'M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7v3',
  flag: 'M5 21V4m0 1c5-5 9 4 15-1v10c-6 5-10-4-15 1',
  plus: 'M12 4v16M4 12h16',
  hint: 'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-5',
  again: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  close: 'M5 5l14 14m0-14L5 19',
  time: 'M12 2.5a9.5 9.5 0 1 0 .01 0M12 6v6l4 2',
  right: 'M9 5l7 7-7 7',
}
function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[name] + '"/></svg>'
}
function label(el, name, text = '') {
  el.innerHTML = icon(name) + text
}
document.querySelectorAll('[data-icon]').forEach((el) => label(el, el.dataset.icon, el.textContent))

function drawBoard() {
  let path = 'M50 50H850V950H50ZM350 50l200 200m0-200-200 200m0 500 200 200m0-200-200 200'
  for (let x = 150; x < 850; x += 100) path += ' M' + x + ' 50v400m0 100v400'
  for (let y = 150; y < 950; y += 100) path += ' M50 ' + y + 'h800'
  for (const i of [19, 25, 27, 29, 31, 33, 35, 54, 56, 58, 60, 62, 64, 70]) {
    const x = 50 + (i % 9) * 100,
      y = 50 + Math.floor(i / 9) * 100
    for (const d of [-1, 1])
      for (const e of [-1, 1]) {
        if (x + 20 * d < 50 || x + 20 * d > 850) continue
        path += ' M' + (x + 23 * d) + ' ' + (y + 8 * e) + 'h' + -15 * d + 'v' + 15 * e
      }
  }
  $('lines').innerHTML = `<g stroke="#6e3c1f" stroke-width="2.15" fill="none"><path d="${path}"/>
   <rect x="39" y="39" width="822" height="922" stroke-width="4"/>
   <rect x="32" y="32" width="836" height="936" stroke-width="1.6"/>
   <path opacity=".7" d="M366 500h66l18-11 18 11h66m-102 0 18 11 18-11"/>
   </g><g fill="#673718" font-family="Brush,serif" font-size="72" text-anchor="middle"><text x="230" y="524">楚 河</text><text x="670" y="524">汉 界</text></g>`
}

// 远峰、云雾和松树只在尺寸变化时绘制。棋子移动不会重绘背景。
function scenery() {
  const canvas = $('scenery')
  const w = window.innerWidth,
    h = window.innerHeight
  const scale = Math.min(1.6, devicePixelRatio)
  canvas.width = w * scale
  canvas.height = h * scale
  const c = canvas.getContext('2d')
  c.scale(scale, scale)
  let seed = 128
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function fade(y, end, ...colors) {
    let g = c.createLinearGradient(0, y, 0, end)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  c.fillStyle = fade(0, h, '#f6f2e7', '#f4eddb', '#e0e5d8', '#d0ddd4')
  c.fillRect(0, 0, w, h)
  const sunX = Math.max(0.059 * w, Math.min(0.125 * w, $('board').getBoundingClientRect().left * 0.6)),
    sunY = 0.26 * h
  c.fillStyle = fade(sunY - 0.05 * h, sunY + 0.05 * h, '#d98559', '#efbf8e')
  c.beginPath()
  c.arc(sunX, sunY, Math.min(w * 0.04, h * 0.053), 0, 2 * Math.PI)
  c.fill()
  for (let i = 0; i < 28; i++) {
    c.fillStyle = '#fff7e524'
    c.fillRect(sunX + (rand() - 0.7) * 0.24 * w, sunY + rand() * 0.085 * h, 0.16 * w * rand(), rand() * 3)
  }
  function ridge(offset, peak, tint, mirror) {
    c.save()
    if (mirror) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    const base = h * offset,
      amp = peak * h
    let heights = []
    for (let i = 0; i <= w; i++)
      heights[i] =
        base -
        amp *
          Math.exp(-i / (w * 0.28)) *
          (0.86 + 0.22 * Math.cos(i * 0.026 + peak * 71) + 0.16 * Math.sin(i * 0.063))
    for (let step = 118; step >= 2; step = Math.floor(step / 2)) {
      let prev = rand() - 0.5,
        next = rand() - 0.5
      for (let i = 0; i <= w; i++) {
        if (i % step === 0) {
          prev = next
          next = rand() - 0.5
        }
        heights[i] += (prev + ((next - prev) * (i % step)) / step) * (step * 0.6 + 3)
      }
    }
    c.fillStyle = fade(base - amp, base, tint, '#abbfb430', '#f8f3e400')
    c.beginPath()
    c.moveTo(0, h)
    heights.forEach((y, x) => c.lineTo(x, y))
    c.lineTo(w, h)
    c.fill()
    for (let i = 0; i < w; i++) {
      const y = heights[i]
      c.globalAlpha = rand() * 0.055
      c.fillStyle = fade(y, y + 90, tint, '#eef3e700')
      c.beginPath()
      c.moveTo(i, y)
      c.lineTo(i + rand() * 16, y + 82)
      c.lineTo(i + rand() * 5, y + 5)
      c.fill()
    }
    c.restore()
  }
  ridge(0.66, 0.36, '#809c944d', false)
  ridge(0.64, 0.4, '#71938866', true)
  ridge(0.83, 0.36, '#567f77a1', false)
  ridge(0.82, 0.31, '#36665eb3', true)
  ridge(1.16, 0.44, '#315952cf', false)
  ridge(1.22, 0.54, '#2c544dcc', true)
  // 飞雁
  c.fillStyle = '#34453fe6'
  for (const [x, y, size] of [
    [0.066, 0.153, 1],
    [0.09, 0.176, 0.61],
    [0.052, 0.207, 0.46],
    [0.91, 0.22, 0.72],
    [0.937, 0.193, 0.49],
  ]) {
    c.save()
    c.translate(w * x, h * y)
    c.scale(size, size)
    c.rotate(rand() - 0.5)
    c.beginPath()
    c.moveTo(-13, -6)
    c.quadraticCurveTo(-6, -5, 0, 0)
    c.quadraticCurveTo(6, -5, 13, -4)
    c.quadraticCurveTo(5, -3, 0, 3)
    c.quadraticCurveTo(-7, -4, -13, -6)
    c.fill()
    c.restore()
  }
  // 近景松枝
  c.strokeStyle = '#234841dc'
  c.lineCap = 'round'
  function pine(x, y, a, l, n) {
    const u = x + l * Math.cos(a),
      v = y + l * Math.sin(a)
    c.lineWidth = n * n * 0.7
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + l * 0.5, y, u, v)
    c.stroke()
    if (n > 1) {
      pine(u, v, a * 0.6 + 0.28 * rand(), l * 0.7, n - 1)
      pine(u, v, a * 0.8 - 0.45 - rand() * 0.65, l * 0.7, n - 1)
      if (n < 4) pine(u, v, a - 0.5 + rand(), l * 0.48, n - 1)
    } else {
      c.lineWidth = 1
      for (let j = 0; j < 65; j++) {
        const x0 = u + (rand() - 0.5) * 18,
          y0 = v - rand() * 6
        c.beginPath()
        c.moveTo(x0, y0)
        c.lineTo(x0 + (rand() - 0.5) * 20, y0 - rand() * 8)
        c.stroke()
      }
    }
  }
  if (w > 760) {
    pine(-38, h * 0.93, -0.59, Math.min(w * 0.061, 100), 5)
    c.translate(w, 0)
    c.scale(-1, 1)
    pine(-28, h * 0.76, -0.45, Math.min(w * 0.046, 81), 5)
  }
}
scenery()
let resizeId
window.addEventListener('resize', () => {
  clearTimeout(resizeId)
  resizeId = setTimeout(scenery, 130)
})
