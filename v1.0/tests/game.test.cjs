const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const rules = require('../src/rules.js')
const studies = require('../src/studies.js')
const { choose, stepLimit, charge, notation } = require('../src/engine.js')
const board = (pieces) => Object.assign(Array(90).fill(0), pieces)
const has = (moves, from, to) => moves.some(([i, j]) => i === from && j === to)

test('标准初始局面和记谱', () => {
  const b = rules.initial()
  for (const s of [1, -1]) {
    assert.equal(b.filter((p) => p * s > 0).length, 16)
    assert.equal(rules.legal(b, s).length, 44)
    assert.equal(rules.check(b, s), false)
  }
  assert.equal(notation(b, [64, 67]), '炮八平五')
  assert.equal(notation(b, [1, 20]), '马2进3')
  assert.equal(rules.play(b, [64, 67])[64], 0)
  assert.equal(b[64], 6)
})
test('蹩马腿、塞象眼、炮架和将帅照面', () => {
  const b = rules.initial()
  assert(has(rules.legal(b, 1), 82, 65))
  b[73] = 7
  assert(!has(rules.legal(b, 1), 82, 65))
  assert(!has(rules.legal(b, 1), 83, 63))
  assert(has(rules.legal(b, 1), 64, 1))
  b[19] = 0
  assert(!has(rules.legal(b, 1), 64, 1))
  const blocked = board({ 4: -1, 40: 5, 85: 1 })
  assert(!has(rules.legal(blocked, 1), 40, 39))
  assert(rules.check(rules.play(blocked, [40, 39]), 1))
})
test('双方无进攻子力判和，有兵时继续', () => {
  const b = board({ 4: -1, 13: -2, 85: 1, 83: 3 })
  assert.equal(rules.turn(b, 1).over.result, 'draw')
  b[54] = 7
  assert.equal(rules.turn(b, 1).over, null)
})
test('允许被将方应将，长将方必须变招', () => {
  let b = board({ 4: -1, 85: 1, 49: 7, 12: 5 }),
    s = 1
  const history = [],
    cycle = [
      [12, 13],
      [4, 3],
      [13, 12],
      [3, 4],
    ]
  for (const m of [...cycle, ...cycle]) {
    const t = rules.turn(b, s, history)
    assert.equal(t.over, null)
    assert(has(t.allowed, ...m))
    history.push({ b, m })
    b = rules.play(b, m)
    s = -s
  }
  const t = rules.turn(b, 1, history)
  assert.deepEqual(t.banned, [cycle[0]])
  assert(!has(t.allowed, ...cycle[0]))
  assert.equal(t.over, null)
})
test('无长将的三次重复局面判和', () => {
  const h = []
  let b = rules.initial()
  for (let n = 0; n < 2; n++) {
    for (const m of [
      [82, 65],
      [1, 20],
      [65, 82],
      [20, 1],
    ]) {
      h.push({ b, m })
      b = rules.play(b, m)
    }
  }
  assert.equal(rules.turn(b, 1, h).over.why, '局面三次重复')
})
test('连续 90 手未吃子才判和，吃子归零', () => {
  const h = []
  let b = rules.initial(),
    s = 1
  const seen = new Set([b.join()])
  for (let i = 0; i < 89; i++) {
    const t = rules.turn(b, s, h)
    assert.equal(t.over, null)
    const candidates = t.allowed.filter((m) => {
      const next = rules.play(b, m)
      return !b[m[1]] && !seen.has(next.join()) && !rules.check(next, -s)
    })
    const m = candidates[(i * 17 + 7) % candidates.length]
    h.push({ b, m })
    b = rules.play(b, m)
    seen.add(b.join())
    s = -s
  }
  const t = rules.turn(b, s, h)
  assert.equal(t.over, null)
  const quiet = t.allowed.find((m) => !b[m[1]] && t.draw[m[0] * 90 + m[1]])
  const take = t.allowed.find((m) => b[m[1]] && !t.draw[m[0] * 90 + m[1]])
  assert(quiet && take)
  assert.equal(rules.turn(rules.play(b, quiet), -s, h.concat({ b, m: quiet })).over.why, '连续 90 步未吃子')
  assert.equal(rules.quietPlies(h.concat({ b, m: take })), 0)
})
test('两方各前三手 15 秒，局时和步时同时扣减', () => {
  for (const minutes of [5, 10, 15]) {
    for (let ply = 0; ply < 6; ply++) assert.equal(stepLimit(minutes, ply), 15000)
    assert.equal(stepLimit(minutes, 6), minutes === 5 ? 60000 : 30000)
  }
  const c = { 1: 300000, [-1]: 300000, step: 15000, since: null }
  assert.equal(charge(c, 1, 15000), '')
  c.since = 20000
  assert.equal(charge(c, 1, 23000), '')
  assert.deepEqual([c[1], c[-1], c.step], [297000, 300000, 12000])
  assert.equal(charge(c, 1, 36000), '步时用尽')
  c[-1] = 850
  c.step = 8000
  assert.equal(charge(c, -1, 42000), '局时用尽')
})
test('两档人机均能一步将死，红黑互换也成立', () => {
  const b = board(studies[0][1])
  for (const s of [1, -1]) {
    const start =
      s === 1
        ? b
        : b
            .slice()
            .reverse()
            .map((p) => -p)
    const t = rules.turn(start, s)
    for (const level of [1, 2]) {
      const m = choose(rules, start, s, t.allowed, t.draw, level)
      assert(has(t.allowed, ...m))
      assert.equal(rules.turn(rules.play(start, m), -s).over.why, '将死')
    }
  }
})
test('九道残局的参考解法均合法，中途只有一种应将', () => {
  assert.equal(studies.length, 9)
  for (const [name, pieces, line] of studies) {
    let b = board(pieces)
    assert(!rules.check(b, -1), name)
    for (const [k, m] of line.entries()) {
      assert(has(rules.legal(b, 1), ...m), name)
      b = rules.play(b, m)
      assert(rules.check(b, -1), name)
      const { allowed, over } = rules.turn(b, -1)
      if (k === line.length - 1) assert.deepEqual(over, { result: 'win', why: '将死' }, name)
      else {
        assert.equal(allowed.length, 1, name)
        b = rules.play(b, allowed[0])
      }
    }
  }
})
test('成品内嵌授权与字体，不引用外部脚本或网络接口', () => {
  const html = readFileSync(join(__dirname, '../index.html'), 'utf8')
  assert.match(html, /data:font\/woff;base64,/)
  assert.match(html, /MIT License/)
  assert.match(html, /SIL OPEN FONT LICENSE/)
  assert.match(html, /connect-src 'none'/)
  assert.doesNotMatch(
    html,
    /<script[^>]+src=|\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|\{\{(code|style|font|licenses)\}\}/,
  )
})
