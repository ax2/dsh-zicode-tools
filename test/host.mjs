// Host-half smoke test: exercises the deterministic helper behind
// `zicode_toolbox` and checks the registration shape.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const mod = await import('../index.js')
const T = mod.__testing
assert.ok(T, 'missing __testing export')

assert.equal(T.transform({ input: 'hello 世界', options: { mode: 'base64', direction: 'encode' } }), 'aGVsbG8g5LiW55WM')
assert.equal(T.transform({ input: 'aGVsbG8g5LiW55WM', options: { mode: 'base64', direction: 'decode' } }), 'hello 世界')
assert.equal(T.transform({ input: 'a b&c', options: { mode: 'url', direction: 'encode' } }), 'a%20b%26c')
assert.equal(T.transform({ input: '616263', options: { mode: 'hex', direction: 'decode' } }), 'abc')
assert.equal(T.transform({ input: '&lt;x&gt;', options: { mode: 'html', direction: 'decode' } }), '<x>')

const expected = createHash('sha256').update('abc').digest('hex')
assert.equal(T.hash({ input: 'abc', options: { algorithm: 'sha256' } }), expected)
assert.equal(T.hash({ input: 'abc', options: { algorithm: 'md5' } }), createHash('md5').update('abc').digest('hex'))
assert.ok(T.hash({ input: 'abc', options: { algorithm: 'sha256', key: 'k' } }).length === 64)

const runs = T.cronNext({ input: '*/5 * * * *', options: { count: 3, utc: true } })
assert.equal(runs.split('\n').length, 4)
assert.ok(runs.includes('T'))
assert.ok(T.cronNext({ input: '0 0 29 2 *', options: { count: 1, utc: true } }).includes('match') === false)

const cidr = T.cidrInfo('192.168.1.10/24')
assert.equal(cidr.network, '192.168.1.0')
assert.equal(cidr.broadcast, '192.168.1.255')
assert.equal(cidr.usableHosts, 254)
assert.equal(T.cidrInfo('10.0.0.9/31').usableHosts, 2)

function base64url(value) { return Buffer.from(JSON.stringify(value)).toString('base64url') }
const token = base64url({ alg: 'HS256', typ: 'JWT' }) + '.' + base64url({ sub: '1', exp: 4102444800 }) + '.sig'
const jwt = JSON.parse(T.decodeJwt(token))
assert.equal(jwt.header.alg, 'HS256')
assert.equal(jwt.payload.sub, '1')
assert.equal(jwt.signaturePresent, true)
assert.equal(jwt.expired, false)

const tokens = T.estimateTokens('hello world 中文字符')
assert.ok(tokens.estimatedTokens > 0)
assert.equal(tokens.cjk, 4)
assert.ok(tokens.range.low <= tokens.estimatedTokens && tokens.range.high >= tokens.estimatedTokens)

let registered
const disposed = []
const ctx = {
  effect(fn) {
    const value = fn()
    if (typeof value === 'function') disposed.push(value)
    return () => {}
  },
  tools: {
    register(tool) { registered = tool; return () => {} },
  },
}
mod.apply(ctx)
assert.ok(registered, 'tool was not registered')
assert.equal(registered.name, 'zicode_toolbox')
assert.equal(registered.parameters.type, 'object')
assert.deepEqual(registered.parameters.required, ['action', 'input'])
assert.equal(typeof registered.execute, 'function')
assert.equal(registered.output.schema.type, 'string')
assert.equal(registered.output.render({}, 'x')[0].text, 'x')
assert.equal(await registered.execute({ action: 'cidr', input: '10.0.0.1/30' }).then(text => JSON.parse(text).network), '10.0.0.0')
await assert.rejects(() => registered.execute({ action: 'nope', input: 'x' }), /Unknown zicode_toolbox action/)

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
assert.ok(pkg.engines && typeof pkg.engines.dsh === 'string', 'missing engines.dsh')
assert.equal(pkg.version, pkg.version.trim())
console.log('ok — zicode_toolbox helper checks passed')
