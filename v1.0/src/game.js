let game, selected, hint, worker, pending, tipTimer, audioCtx
let settings = { minutes: 10, level: 2, human: 1 }
let sound = true

function notify(text) {
  clearTimeout(tipTimer)
  $('tip').textContent = text
  tipTimer = setTimeout(() => ($('tip').textContent = ''), 2200)
}
function enableAudio() {
  if (!sound || !window.AudioContext) return
  try {
    audioCtx ??= new AudioContext()
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
  } catch {}
}
function knock(take) {
  if (!sound || !audioCtx || audioCtx.state !== 'running') return
  const t = audioCtx.currentTime
  for (const freq of take ? [295, 757, 1346] : [425, 1012]) {
    const osc = audioCtx.createOscillator(),
      gain = audioCtx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(35 / freq, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (take ? 0.14 : 0.077))
    osc.connect(gain).connect(audioCtx.destination)
    osc.start(t)
    osc.stop(t + 0.16)
  }
}
function stopThinking() {
  clearTimeout(pending)
  worker?.terminate()
  worker = null
}
function start(study = -1) {
  stopThinking()
  $('popup').close()
  notify('')
  const puzzle = studies[study]
  const human = puzzle ? 1 : settings.human || (Math.random() < 0.5 ? 1 : -1)
  const ms = settings.minutes * 60000
  const b = puzzle ? Object.assign(Array(90).fill(0), puzzle[1]) : rules.initial()
  game = {
    human,
    study,
    puzzle,
    b,
    history: [],
    side: 1,
    over: null,
    started: human === -1,
    turn: rules.turn(b, 1),
    clock: { 1: ms, [-1]: ms, step: stepLimit(settings.minutes, 0), since: null },
  }
  selected = hint = null
  $('match').setAttribute('aria-pressed', !puzzle)
  $('practice').setAttribute('aria-pressed', !!puzzle)
  label($('secondary'), puzzle ? 'hint' : 'flag', puzzle ? '提示' : '认输')
  label($('start'), puzzle ? 'again' : 'plus', puzzle ? '重试' : '新对局')
  render()
  resume()
}
function resume() {
  if (game.over || $('popup').open) return
  if (game.started && !game.puzzle) game.clock.since = Date.now()
  if (game.side !== game.human) think()
}
function tick() {
  if (game.over || game.clock.since === null) return
  const why = charge(game.clock, game.side, Date.now())
  if (why) finish(-game.side, why)
  else showTime()
}
function think() {
  stopThinking()
  const { turn, b, side } = game
  const args = [b, side, turn.allowed, turn.draw, settings.level]
  function reply(m) {
    if (!game.over && !$('popup').open && game.b === b && game.side === side) move(m)
  }
  function fallback() {
    stopThinking()
    pending = setTimeout(() => reply(choose(rules, ...args.slice(0, 4), 1)), 80)
  }
  pending = setTimeout(
    () => {
      if (turn.allowed.length === 1) return reply(turn.allowed[0])
      let url
      try {
        const code =
          [initial, createRules, choose].map((f) => f.toString()).join('\n') +
          '\nonmessage=e=>postMessage(choose(createRules(),...e.data))'
        url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        const current = (worker = new Worker(url))
        current.onmessage = (e) => {
          if (worker === current) reply(e.data)
        }
        current.onerror = (e) => {
          e.preventDefault()
          if (worker === current) fallback()
        }
        current.postMessage(args)
      } catch {
        fallback()
      } finally {
        if (url) URL.revokeObjectURL(url)
      }
    },
    game.puzzle ? 430 : 360,
  )
}
function move(m) {
  tick()
  if (game.over) return
  stopThinking()
  const { b, side, history, puzzle } = game
  history.push({ b, side, m, label: notation(b, m) })
  game.b = rules.play(b, m)
  game.side = -side
  selected = hint = null
  game.turn = rules.turn(game.b, game.side, history)
  game.clock.step = stepLimit(settings.minutes, history.length)
  knock(!!b[m[1]])
  const over = game.turn.over
  if (over) return finish({ draw: 0, loss: -1, win: 1 }[over.result], over.why)
  if (puzzle && history.length >= puzzle[2].length * 2 - 1) return finish(-1, '已用完限定步数')
  render()
  resume()
}
function pick(i) {
  if (game.over || game.side !== game.human || $('popup').open) return
  const { b, side, turn } = game
  if (b[i] * side > 0) {
    if (!game.started) {
      game.started = true
      if (!game.puzzle) $('history').querySelector('.empty').lastChild.textContent = '请选择落点'
      resume()
    }
    if (hint && hint[0] !== i) {
      hint = null
      player('self', game.human)
    }
    selected = i
    drawPieces()
    return
  }
  const same = ([a, z]) => a === selected && z === i
  let m = turn.allowed.find(same)
  if (m) move(m)
  else if (turn.banned.some(same)) notify('长将，请变招')
}
function undo() {
  tick()
  if (game.over && !game.puzzle) return
  const { history, human } = game
  let k = history.length - 1
  while (k >= 0 && history[k].side !== human) k--
  if (k < 0) return
  stopThinking()
  $('popup').close()
  game.b = history[k].b
  game.side = human
  game.over = null
  history.length = k
  game.clock.step = stepLimit(settings.minutes, k)
  game.turn = rules.turn(game.b, human, history)
  selected = hint = null
  render()
  resume()
}
function suggest() {
  const { puzzle, history, b, turn } = game
  const line = puzzle[2]
  const onLine = history.every(({ m, side }, k) => side === -1 || m.join() === line[k / 2]?.join())
  if (!onLine) return notify('已偏离参考解法，可悔棋或重试')
  const next = line[history.length / 2]
  if (!next || !turn.allowed.some((m) => m.join() === next.join())) return
  hint = next
  selected = next[0]
  drawPieces()
  player('self', game.human)
}
function finish(winner, why) {
  stopThinking()
  game.over = { winner, why }
  game.clock.since = null
  selected = hint = null
  render()
  const { puzzle, study, human } = game
  const won = winner === human
  const title = puzzle ? (won ? '破局成功' : '再试一次') : winner ? (won ? '你赢了' : '本局落败') : '和棋'
  const next = puzzle && won && study + 1 < studies.length
  const action = puzzle ? (won ? (next ? '下一题' : '选择残局') : '重新挑战') : '再来一局'
  openPanel(
    title,
    '<p>' +
      (puzzle ? puzzle[0] + ' · ' : winner ? (winner === 1 ? '红' : '黑') + '方胜 · ' : '') +
      why +
      '</p><button class="primary" id="again">' +
      action +
      '</button><button class="ghost" id="review">查看棋盘</button>',
  )
  $('again').onclick = () => (puzzle && won && !next ? studyList() : start(next ? study + 1 : study))
  $('review').onclick = dismiss
}

// 格子只创建一次。每次落子仅更新改变的棋子和状态标记。
drawBoard()
const cells = Array.from({ length: 90 }, (_, k) => {
  const el = document.createElement('button')
  el.onclick = () => pick(game.human === 1 ? k : 89 - k)
  $('grid').append(el)
  return el
})
function drawPieces() {
  const { b, human, side, history, turn, over } = game
  const last = history.at(-1)?.m
  const targets = turn.allowed.filter((m) => m[0] === selected).map((m) => m[1])
  const check = rules.check(b, side)
  cells.forEach((el, k) => {
    const i = human === 1 ? k : 89 - k,
      p = b[i]
    const desc =
      (p ? (p > 0 ? '红' : '黑') + pieceName(p) : '空位') +
      '，第' +
      (Math.floor(k / 9) + 1) +
      '行第' +
      ((k % 9) + 1) +
      '列'
    el.dataset.index = i
    el.setAttribute('aria-label', desc)
    el.className =
      'cell' +
      (p * human > 0 && !over && side === human ? ' own' : '') +
      (last?.[0] === i ? ' from' : '') +
      (last?.[1] === i ? ' last' : '') +
      (i === selected ? ' selected' : '') +
      (targets.includes(i) ? ' target' : '') +
      (hint?.[1] === i ? ' hint' : '') +
      (check && p === side ? ' check' : '')
    if (el.dataset.man !== String(p)) {
      el.dataset.man = p
      el.innerHTML = p ? '<span class="stone' + (p > 0 ? ' red' : '') + '">' + pieceName(p) + '</span>' : ''
    }
  })
}
function player(id, s) {
  const { side, puzzle, human, history, over } = game
  const me = s === human
  const active = s === side && !over
  const el = $(id)
  const inCheck = active && rules.check(game.b, s)
  const status = over
    ? over.winner === s
      ? '胜方'
      : over.winner
        ? '负方'
        : '和棋'
    : !active
      ? s > 0
        ? '红方'
        : '黑方'
      : inCheck
        ? '被将军'
        : me
          ? '轮到你走'
          : '思考中'
  const name = puzzle
    ? me
      ? hint
        ? '提示 · ' + notation(game.b, hint)
        : '红方先行'
      : puzzle[0]
    : me
      ? '我方'
      : '电脑'
  const detail = puzzle
    ? '<div class="clock">' +
      (me
        ? '剩余 ' + Math.max(0, puzzle[2].length - Math.ceil(history.length / 2)) + ' 手'
        : '第 ' + (game.study + 1) + ' 题 · ' + puzzle[2].length + ' 步杀') +
      '</div>'
    : '<div class="clock"><b>' +
      icon('time') +
      '<span id="' +
      id +
      'Time"></span></b><span>步时 <em id="' +
      id +
      'Step"></em> 秒</span></div>'
  el.classList.toggle('active', !!active)
  el.innerHTML =
    '<span class="badge' +
    (s > 0 ? ' red' : '') +
    '">' +
    pieceName(s) +
    '</span><div class="bio"><div class="who"><strong>' +
    name +
    '</strong><small class="' +
    (inCheck ? 'alert' : '') +
    '">' +
    status +
    '</small></div>' +
    detail +
    '</div>'
}
function showTime() {
  if (game.puzzle) return
  for (const id of ['self', 'opponent']) {
    const s = id === 'self' ? game.human : -game.human
    const f = (n) => String(n).padStart(2, '0')
    const t = Math.ceil(game.clock[s] / 1000)
    $(id + 'Time').textContent = f(Math.floor(t / 60)) + ':' + f(t % 60)
    const step = $(id + 'Step')
    const sec = Math.ceil(
      (s === game.side ? game.clock.step : stepLimit(settings.minutes, game.history.length + 1)) / 1000,
    )
    step.textContent = f(sec)
    step.classList.toggle('low', sec <= 5)
  }
}
function render() {
  drawPieces()
  player('self', game.human)
  player('opponent', -game.human)
  showTime()
  const { history, puzzle, side, over, human } = game
  $('undo').disabled = (!puzzle && !!over) || !history.some((h) => h.side === human)
  $('secondary').disabled = !!over || (!!puzzle && side !== human)
  const log = $('history')
  $('round').textContent = over ? over.why : '第 ' + (Math.floor(history.length / 2) + 1) + ' 回合'
  let html = ''
  for (let k = 0; k < history.length; k += 2) {
    html +=
      '<div class="entry"><span>' +
      (k / 2 + 1) +
      '</span><span>' +
      history[k].label +
      '</span><span>' +
      (history[k + 1]?.label || '') +
      '</span></div>'
  }
  log.innerHTML =
    html ||
    `<div class="empty"><svg viewBox="0 0 96 60" aria-hidden="true"><path d="M7 52h82M17 56h55M77 56h6M23 40v5c0 9 38 9 38 0v-5M61 40a19 7 0 1 0 0 .01M30 39q10-7 24 0M16 13l11-3m-6 9 13-4M37 5l3 4"/><g transform="rotate(-32 64 25)"><ellipse cx="64" cy="23" rx="20" ry="10"/><ellipse cx="64" cy="23" rx="16" ry="7"/><path d="M44 23v5c0 14 40 14 40 0v-5M63 19v8m-5-5h12m-11 3h10"/></g></svg>${over ? '对局已结束' : puzzle ? '执红，在限定步数内取胜' : side === human ? (game.started ? '轮到你走' : '点选棋子，开始对弈') : '红方先行'}</div>`
  log.scrollTop = log.scrollHeight
}

// 单机模式下打开菜单暂停，取消后继续原局。
function openPanel(title, html) {
  if (!game.over) {
    tick()
    if (game.over) return false
  }
  stopThinking()
  game.clock.since = null
  notify('')
  $('title').textContent = title
  $('content').innerHTML = html
  if (!$('popup').open) $('popup').showModal()
  $('popup').scrollTop = 0
  return true
}
function dismiss() {
  $('popup').close()
  resume()
}
function setup() {
  const options = { ...settings }
  function group(name, key, entries) {
    const buttons = entries.map(
      ([v, t]) =>
        '<button data-key="' +
        key +
        '" value="' +
        v +
        '" aria-pressed="' +
        (options[key] === v) +
        '">' +
        t +
        '</button>',
    )
    return '<strong>' + name + '</strong><div class="options">' + buttons.join('') + '</div>'
  }
  const html =
    group('执棋方', 'human', [
      [1, '执红先行'],
      [-1, '执黑后行'],
      [0, '随机'],
    ]) +
    group('每方局时', 'minutes', [
      [5, '5 分钟'],
      [10, '10 分钟'],
      [15, '15 分钟'],
    ]) +
    group('电脑棋力', 'level', [
      [1, '入门'],
      [2, '普通'],
    ]) +
    '<p id="note"></p><button class="primary" id="begin">开始对弈</button>'
  if (!openPanel('新对局', html)) return
  function describe() {
    $('note').textContent =
      '双方各自前三手每手 15 秒，之后每手 ' +
      stepLimit(options.minutes, 6) / 1000 +
      ' 秒。' +
      (!game.over && game.started ? '开始后将结束当前对局。' : '')
  }
  describe()
  for (const button of document.querySelectorAll('.options button')) {
    button.onclick = () => {
      options[button.dataset.key] = Number(button.value)
      for (const el of button.parentElement.children) el.setAttribute('aria-pressed', el === button)
      describe()
    }
  }
  $('begin').onclick = () => {
    settings = options
    start()
  }
}
function studyList() {
  const items = studies.map(
    ([name, , line], k) =>
      `<button class="study${game.study === k ? ' current' : ''}" value="${k}"><span>0${k + 1}</span><strong>${name}</strong><small>${line.length} 步杀</small>${icon('right')}</button>`,
  )
  if (!openPanel('残局练习', '<p>红先，不限时。选题后将替换当前棋局。</p>' + items.join(''))) return
  document.querySelectorAll('.study').forEach((el) => (el.onclick = () => start(Number(el.value))))
}
$('match').onclick = setup
$('practice').onclick = studyList
$('undo').onclick = undo
$('secondary').onclick = () => {
  if (game.puzzle) return suggest()
  if (
    openPanel(
      '确认认输？',
      '<p>本局将判对方获胜。</p><button class="primary" id="keep">继续对弈</button><button class="ghost" id="resign">确认认输</button>',
    )
  ) {
    $('keep').onclick = dismiss
    $('resign').onclick = () => finish(-game.human, '认输')
  }
}
$('start').onclick = () => (game.puzzle ? start(game.study) : setup())
$('help').onclick = () => {
  if (
    openPanel(
      '玩法说明',
      `
    <strong>人机对弈</strong>
    <p>红先黑后，己方始终在下。点选己方棋子，再点绿色落点。点击空白处会保留选择。选择「新对局」可更换执棋方、局时和电脑棋力。</p>
    <p>执红首次选子后开始计时，执黑开局立即计时。双方各自前三手限时 15 秒。此后 5 分钟局每手 60 秒，其余每手 30 秒。局时或步时耗尽判负。打开菜单暂停，悔棋不返还已用局时。</p>
    <strong>胜负与和棋</strong>
    <p>将死、困毙均判负。单方长将必须变招。中性局面三次重复、连续 90 手未吃子、双方均无进攻子力或满 200 回合判和。</p>
    <strong>残局练习</strong>
    <p>在限定的红方步数内取胜。提示会标出参考走法。偏离参考走法也可以取胜。</p>
    <strong>关于婉皓象棋</strong>
    <p>© 2026 婉皓象棋。对局只在当前页面运行，刷新后清空。代码使用 MIT 许可，Ma Shan Zheng 字体子集使用 SIL OFL 1.1 许可。</p>
    <details><summary>查看许可全文</summary><pre id="notice"></pre></details>`,
    )
  )
    $('notice').textContent = $('licenses').textContent
}
$('close').onclick = dismiss
$('popup').oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
$('popup').onclick = (e) => {
  if (e.target !== $('popup')) return
  const r = $('popup').getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
}
$('sound').onclick = () => {
  sound = !sound
  $('sound').setAttribute('aria-pressed', sound)
  label($('sound'), sound ? 'volume' : 'mute')
  if (sound) {
    enableAudio()
    knock(false)
  }
  notify(sound ? '已开启音效' : '已关闭音效')
}
document.addEventListener('pointerdown', enableAudio)
start()
setInterval(tick, 150)
