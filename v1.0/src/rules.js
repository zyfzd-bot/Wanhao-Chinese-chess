// 正数为红、负数为黑。棋盘从黑方左上角按行编号 0 到 89。
// 子力编码 1 至 7 依次为将、士、象、马、车、炮、兵。
function createRules() {
  const X = (i) => i % 9,
    Y = (i) => (i / 9) | 0
  function moves(b, s, attack = false) {
    let list = []
    for (let i = 0; i < 90; i++) {
      let p = b[i] * s
      if (p <= 0) continue
      let x = X(i),
        y = Y(i),
        home = (r) => (s === 1 ? r >= 5 : r <= 4)
      function add(dx, dy) {
        let a = x + dx,
          r = y + dy,
          j = i + dx + dy * 9
        if (a >= 0 && a < 9 && r >= 0 && r < 10 && b[j] * s <= 0) list.push([i, j])
      }
      for (let d of [-1, 1]) {
        if (p === 7) {
          if (!home(y)) add(d, 0)
          if (d === 1) add(0, -s)
        }
        for (let e of [-1, 1]) {
          if (p === 2 && Math.abs(x + d - 4) <= 1 && Math.abs(y + e - (s === 1 ? 8 : 1)) <= 1) add(d, e)
          if (p === 3 && home(y + 2 * e) && !b[i + d + 9 * e]) add(d * 2, e * 2)
          if (p === 4) {
            if (!b[i + d]) add(2 * d, e)
            if (!b[i + 9 * e]) add(d, 2 * e)
          }
          let dx = e === 1 ? d : 0,
            dy = e === 1 ? 0 : d
          if (p === 1 && Math.abs(x + dx - 4) <= 1 && Math.abs(y + dy - (s === 1 ? 8 : 1)) <= 1) add(dx, dy)
          if (p === 5 || p === 6 || (attack && p === 1 && !dx)) {
            let screen = false
            for (let a = x + dx, r = y + dy; a >= 0 && a < 9 && r >= 0 && r < 10; a += dx, r += dy) {
              let j = a + 9 * r,
                q = b[j] * s
              if (!q) {
                if (!screen && p !== 1) list.push([i, j])
                continue
              }
              if (p === 6 && !screen) {
                screen = true
                continue
              }
              if (q < 0 && (p !== 1 || q === -1)) list.push([i, j])
              break
            }
          }
        }
      }
    }
    return list
  }
  // 预计算直线和马步，只检查能威胁将帅的格子。
  const rays = [],
    horses = []
  for (let i = 0; i < 90; i++) {
    rays[i] = []
    horses[i] = []
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const line = []
      for (let x = X(i) + dx, y = Y(i) + dy; x >= 0 && x < 9 && y >= 0 && y < 10; x += dx, y += dy)
        line.push(x + 9 * y)
      rays[i].push(line)
      for (const k of [-1, 1]) {
        const x = X(i) + 2 * dx + dy * k,
          y = Y(i) + 2 * dy + dx * k
        if (x >= 0 && x < 9 && y >= 0 && y < 10) {
          const from = x + 9 * y
          horses[i].push([from, from - dx - 9 * dy])
        }
      }
    }
  }
  function check(b, s) {
    const i = b.indexOf(s)
    if (i < 0) return false
    // 非标准排局可能把将帅放在九宫之外。
    if (Math.abs(X(i) - 4) > 1 || Math.abs(Y(i) - (s === 1 ? 8 : 1)) > 1)
      return moves(b, -s, true).some((m) => b[m[1]] === s)
    if (b[i - s * 9] === -7 * s || b[i + 1] === -7 * s || b[i - 1] === -7 * s) return true
    for (const [from, leg] of horses[i]) if (b[from] === -4 * s && !b[leg]) return true
    for (let dir = 0; dir < 4; dir++) {
      let screen = false
      for (const j of rays[i][dir]) {
        const piece = b[j] * s
        if (!piece) continue
        if (screen) {
          if (piece === -6) return true
          break
        }
        if (piece === -5 || (dir >= 2 && piece === -1)) return true
        screen = true
      }
    }
    return false
  }
  function play(b, [i, j]) {
    let t = b.slice()
    t[j] = t[i]
    t[i] = 0
    return t
  }
  function legal(b, s) {
    return moves(b, s).filter((m) => !check(play(b, m), s))
  }
  // 双方只剩将帅、士仕和象相时立即判和。
  const isAttacker = (p) => Math.abs(p) >= 4
  const noAttackers = (b) => !b.some(isAttacker)
  // 只有防守子吃掉最后一个进攻子，才会触发上述判和。
  const takesLast = (b, m) =>
    isAttacker(b[m[1]]) && !isAttacker(b[m[0]]) && !b.some((p, i) => i !== m[1] && isAttacker(p))
  // 历史记录的是落子前的局面。只比较行棋方相同的局面。
  // null 代表没有重复，0 代表中性重复，1 或 -1 代表单方长将。
  function repetition(b, side, history) {
    let seen = 0
    for (let i = history.length - 2; i >= 0; i -= 2) {
      const prev = history[i].b
      if (!prev.every((p, k) => p === b[k]) || ++seen < 2) continue
      let red = true,
        black = true
      for (let k = i; k < history.length; k++) {
        const mover = (k - i) % 2 ? -side : side
        const after = history[k + 1]?.b || b
        if (mover === 1 && red) red = check(after, -1)
        if (mover === -1 && black) black = check(after, 1)
        if (!red && !black) break
      }
      return red === black ? 0 : red ? 1 : -1
    }
    return null
  }
  // 从当前着法记录计算，悔棋时自动还原不吃子手数。
  const quietLimit = 90
  function quietPlies(history) {
    let n = 0
    for (let i = history.length - 1; i >= 0 && n < quietLimit; i--) {
      const h = history[i]
      if (h.b[h.m[1]]) break
      n++
    }
    return n
  }
  // 允许应将方回到重复局面，长将方下一手必须变招。
  function turn(b, side, history = [], raw = legal(b, side)) {
    const allowed = [],
      banned = [],
      draw = {}
    const loss = (why) => ({ result: side === 1 ? 'loss' : 'win', why })
    const finish = (over) => ({ allowed, banned, draw, over })
    if (noAttackers(b)) return finish({ result: 'draw', why: '双方均无进攻子力' })
    if (!raw.length) return finish(loss(check(b, side) ? '将死' : '困毙'))
    const quiet = quietPlies(history)
    if (quiet >= quietLimit) return finish({ result: 'draw', why: '连续 90 步未吃子' })
    if (repetition(b, side, history) === 0) return finish({ result: 'draw', why: '局面三次重复' })
    if (history.length >= 400) return finish({ result: 'draw', why: '达到 200 回合' })
    const prior = history.concat({ b })
    for (const m of raw) {
      if (takesLast(b, m)) draw[m[0] * 90 + m[1]] = true
      else if (history.length >= 7) {
        const after = play(b, m)
        const cycle = repetition(after, -side, prior)
        if (cycle === side) {
          banned.push(m)
          continue
        }
        if (
          cycle === 0 ||
          ((prior.length === 400 || (quiet === quietLimit - 1 && !b[m[1]])) && legal(after, -side).length)
        )
          draw[m[0] * 90 + m[1]] = true
      }
      allowed.push(m)
    }
    return finish(allowed.length ? null : loss('长将无变'))
  }
  return { initial, legal, check, play, turn, quietPlies }
}
function initial() {
  const b = Array(90).fill(0)
  ;[5, 4, 3, 2, 1, 2, 3, 4, 5].forEach((p, i) => {
    b[i] = -p
    b[89 - i] = p
  })
  for (const i of [19, 25, 27, 29, 31, 33, 35]) {
    b[i] = i < 27 ? -6 : -7
    b[89 - i] = -b[i]
  }
  return b
}

const rules = createRules()
if (typeof module !== 'undefined') module.exports = rules
