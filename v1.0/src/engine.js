// 两档轻量搜索，仅依赖当前局面和规则给出的根节点走法。
function choose(rules, board, side, moves, draws, level) {
  const value = [0, 20000, 200, 215, 415, 920, 450, 95]
  const worth = (p) => value[Math.abs(p)]
  function score(b, s) {
    let sum = 0
    for (let i = 0; i < 90; i++) {
      const p = b[i]
      if (!p) continue
      const rank = Math.floor((p > 0 ? 89 - i : i) / 9)
      const center = 4 - Math.abs((i % 9) - 4)
      let v = worth(p)
      if (Math.abs(p) === 7) v += rank >= 5 ? 65 + center * 12 : rank * 6
      if (Math.abs(p) === 4) v += center * 7 + Math.min(4, rank) * 9
      if (Math.abs(p) === 5) v += Math.min(rank, 3) * 6 + center * 2
      sum += Math.sign(p) * v
    }
    return sum * s
  }
  const order = (b, actions) => actions.sort((a, c) => worth(b[c[1]]) - worth(b[a[1]]))
  function search(b, s, d, alpha, beta) {
    if (!d) return score(b, s)
    const actions = rules.legal(b, s)
    if (!actions.length) return -50000 - d
    for (const m of order(b, actions)) {
      const next = rules.play(b, m)
      let v = -search(next, -s, d - 1, -beta, -alpha)
      if (v >= beta) return v
      alpha = Math.max(v, alpha)
    }
    return alpha
  }
  let best = moves[0],
    max = -Infinity
  for (const m of order(board, moves.slice())) {
    const after = rules.play(board, m)
    const draw = draws[m[0] * 90 + m[1]]
    const noise = Math.random() * (level === 1 ? 54 : 12)
    const v = draw ? 0 : -search(after, -side, level, -Infinity, noise - max) + noise
    if (v > max) {
      max = v
      best = m
    }
  }
  return best
}

// 每手用掉的时间同时从局时和步时中扣除，切换行棋方时只重置步时。
function stepLimit(minutes, ply) {
  return ply < 6 ? 15000 : minutes === 5 ? 60000 : 30000
}
function charge(clock, side, now) {
  if (clock.since === null) return ''
  const ms = Math.max(0, now - clock.since)
  clock.since = Math.max(now, clock.since)
  const reason = clock[side] <= clock.step ? '局时用尽' : '步时用尽'
  clock[side] = Math.max(0, clock[side] - ms)
  clock.step = Math.max(0, clock.step - ms)
  return clock[side] && clock.step ? '' : reason
}
function pieceName(p) {
  return (p > 0 ? ' 帅仕相马车炮兵' : ' 将士象马车炮卒')[Math.abs(p)]
}
function notation(b, [i, j]) {
  const p = b[i],
    s = Math.sign(p),
    x = i % 9,
    y = j % 9
  const num = (n) => (s > 0 ? '〇一二三四五六七八九'[n] : String(n))
  const file = (k) => num(s > 0 ? 9 - k : k + 1)
  const r = Math.floor(i / 9) - Math.floor(j / 9)
  const peers = b.map((q, k) => (q === p && k % 9 === x ? k : -1)).filter((k) => k >= 0)
  if (s < 0) peers.reverse()
  const at = peers.indexOf(i)
  const prefix =
    peers.length === 1
      ? pieceName(p) + file(x)
      : (at === 0 ? '前' : at === peers.length - 1 ? '后' : peers.length === 3 ? '中' : num(at + 1)) +
        pieceName(p)
  return prefix + (r === 0 ? '平' : r * s > 0 ? '进' : '退') + (x !== y ? file(y) : num(Math.abs(r)))
}
if (typeof module !== 'undefined') module.exports = { choose, stepLimit, charge, notation }
