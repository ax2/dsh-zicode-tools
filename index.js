/**
 * Zicode tools — Host half.
 *
 * The browser toolbox runs entirely in the page. This Host half adds one
 * small, read-only tool so an Agent can call the same deterministic helpers
 * (encoding, hashing, cron, CIDR, JWT decode, token estimate) without a
 * network round trip. It neither reads session data nor writes files.
 */

import { createHash, createHmac } from 'node:crypto'

export const inject = ['tools']

const ACTIONS = ['transform', 'hash', 'cron_next', 'cidr', 'jwt_decode', 'token_estimate']

/* ------------------------------------------------------------------ helpers */

const HTML_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–',
  laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  times: '×', divide: '÷', deg: '°', plusmn: '±', micro: 'µ',
  para: '¶', sect: '§', euro: '€', pound: '£', yen: '¥', cent: '¢',
}

function utf8ToBase64(text) {
  return Buffer.from(text, 'utf8').toString('base64')
}

function base64ToUtf8(text) {
  const normalized = text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4)
  return Buffer.from(padded, 'base64').toString('utf8')
}

function htmlEncode(text) {
  return text.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

function htmlDecode(text) {
  return text.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    const named = HTML_ENTITIES[body.toLowerCase()]
    return named === undefined ? match : named
  })
}

function unicodeEncode(text) {
  return Array.from(text).map((char) => {
    const code = char.codePointAt(0)
    return code > 0xffff
      ? '\\u{' + code.toString(16).toUpperCase() + '}'
      : '\\u' + code.toString(16).toUpperCase().padStart(4, '0')
  }).join('')
}

function unicodeDecode(text) {
  return text.replace(/\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})/g, (match, braced, plain) => {
    const code = Number.parseInt(braced === undefined ? plain : braced, 16)
    if (!Number.isFinite(code) || code > 0x10ffff) throw new Error('invalid Unicode escape')
    return String.fromCodePoint(code)
  })
}

function hexEncode(text) {
  return Buffer.from(text, 'utf8').toString('hex').toUpperCase().replace(/(..)(?=.)/g, '$1 ')
}

function hexDecode(text) {
  const cleaned = text.replace(/0x/gi, '').replace(/[\s,;:-]+/g, '')
  if (cleaned === '' || !/^[0-9a-fA-F]+$/.test(cleaned) || cleaned.length % 2 !== 0) throw new Error('Hex must be byte pairs such as 41 42')
  return Buffer.from(cleaned, 'hex').toString('utf8')
}

function transform(args) {
  const options = args.options || {}
  const mode = String(options.mode || 'base64')
  const direction = String(options.direction || 'encode')
  const text = String(args.input)
  if (direction === 'encode') {
    if (mode === 'base64') return utf8ToBase64(text)
    if (mode === 'base64url') return utf8ToBase64(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    if (mode === 'url') return encodeURIComponent(text)
    if (mode === 'html') return htmlEncode(text)
    if (mode === 'unicode') return unicodeEncode(text)
    if (mode === 'hex') return hexEncode(text)
  } else {
    if (mode === 'base64' || mode === 'base64url') return base64ToUtf8(text)
    if (mode === 'url') return decodeURIComponent(text)
    if (mode === 'html') return htmlDecode(text)
    if (mode === 'unicode') return unicodeDecode(text)
    if (mode === 'hex') return hexDecode(text)
  }
  throw new Error('Unknown transform mode/direction: ' + mode + '/' + direction)
}

function hash(args) {
  const options = args.options || {}
  const algorithm = String(options.algorithm || 'sha256').toLowerCase().replace('-', '')
  const encoding = options.encoding === 'base64' ? 'base64' : 'hex'
  if (!['sha1', 'sha256', 'sha384', 'sha512', 'md5'].includes(algorithm)) throw new Error('Unsupported hash algorithm: ' + algorithm)
  if (options.key !== undefined && options.key !== null && options.key !== '') {
    return createHmac(algorithm, String(options.key)).update(String(args.input), 'utf8').digest(encoding)
  }
  return createHash(algorithm).update(String(args.input), 'utf8').digest(encoding)
}

const CRON_MONTH_NAMES = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 }
const CRON_DOW_NAMES = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 }

function expandCronNames(field, names) {
  return field.replace(/[A-Za-z]+/g, token => {
    const value = names[token.toUpperCase()]
    return value === undefined ? token : String(value)
  })
}

function parseCronField(field, min, max) {
  const values = new Set()
  for (const part of field.split(',')) {
    if (part === '') return null
    const [range, stepText] = part.split('/')
    const step = stepText === undefined ? 1 : Number(stepText)
    if (!Number.isInteger(step) || step <= 0) return null
    if (range === '*') {
      for (let value = min; value <= max; value += step) values.add(value)
      continue
    }
    const bounds = range.split('-')
    const start = Number(bounds[0])
    const end = bounds.length === 1 ? start : Number(bounds[1])
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end) return null
    for (let value = start; value <= end; value += step) values.add(value)
  }
  return values.size === 0 ? null : [...values].sort((a, b) => a - b)
}

function parseCron(expression) {
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5 && parts.length !== 6) return null
  const hasSeconds = parts.length === 6
  const rawDay = parts[hasSeconds ? 3 : 2]
  const rawMonth = parts[hasSeconds ? 4 : 3]
  const rawWeekday = parts[hasSeconds ? 5 : 4]
  const dayText = rawDay === '?' ? '*' : rawDay
  const weekdayText = rawWeekday === '?' ? '*' : rawWeekday
  const second = parseCronField(hasSeconds ? parts[0] : '0', 0, 59)
  const minute = parseCronField(parts[hasSeconds ? 1 : 0], 0, 59)
  const hour = parseCronField(parts[hasSeconds ? 2 : 1], 0, 23)
  const day = parseCronField(dayText, 1, 31)
  const month = parseCronField(expandCronNames(rawMonth, CRON_MONTH_NAMES), 1, 12)
  const weekdayRaw = parseCronField(expandCronNames(weekdayText, CRON_DOW_NAMES), 0, 7)
  if (second === null || minute === null || hour === null || day === null || month === null || weekdayRaw === null) return null
  return {
    second,
    minute,
    hour,
    day,
    month,
    weekday: [...new Set(weekdayRaw.map(value => value === 7 ? 0 : value))].sort((a, b) => a - b),
    dayRestricted: !dayText.startsWith('*'),
    weekdayRestricted: !weekdayText.startsWith('*'),
  }
}

function nextCronRuns(parsed, count, utc) {
  const runs = []
  const now = Date.now()
  const first = new Date(now)
  if (utc) first.setUTCHours(0, 0, 0, 0)
  else first.setHours(0, 0, 0, 0)
  for (let offset = 0; offset < 366 * 4 && runs.length < count; offset += 1) {
    let year, monthIndex, dayOfMonth, weekday
    if (utc) {
      const day = new Date(first.getTime() + offset * 86400000)
      year = day.getUTCFullYear()
      monthIndex = day.getUTCMonth()
      dayOfMonth = day.getUTCDate()
      weekday = day.getUTCDay()
    } else {
      const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + offset)
      year = day.getFullYear()
      monthIndex = day.getMonth()
      dayOfMonth = day.getDate()
      weekday = day.getDay()
    }
    if (!parsed.month.includes(monthIndex + 1)) continue
    const dayMatch = parsed.day.includes(dayOfMonth)
    const weekdayMatch = parsed.weekday.includes(weekday)
    const dateMatch = parsed.dayRestricted && parsed.weekdayRestricted
      ? dayMatch || weekdayMatch
      : dayMatch && weekdayMatch
    if (!dateMatch) continue
    for (const hour of parsed.hour) {
      for (const minute of parsed.minute) {
        for (const second of parsed.second) {
          const candidate = utc
            ? Date.UTC(year, monthIndex, dayOfMonth, hour, minute, second)
            : new Date(year, monthIndex, dayOfMonth, hour, minute, second).getTime()
          if (candidate > now) {
            runs.push(new Date(candidate))
            if (runs.length >= count) return runs
          }
        }
      }
    }
  }
  return runs
}

function cronNext(args) {
  const options = args.options || {}
  const parsed = parseCron(String(args.input))
  if (parsed === null) throw new Error('Invalid cron expression (5 or 6 fields supported)')
  const count = Math.min(20, Math.max(1, Number(options.count) || 5))
  const runs = nextCronRuns(parsed, count, options.utc === true)
  if (runs.length === 0) return 'No match found within the next 4 years.'
  return ['times are ISO 8601 (UTC):']
    .concat(runs.map((run, index) => (index + 1) + '. ' + run.toISOString()))
    .join('\n')
}

function parseIPv4Int(text) {
  const parts = String(text).trim().split('.')
  if (parts.length !== 4) return null
  let value = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const number = Number(part)
    if (number > 255) return null
    value = value * 256 + number
  }
  return value >>> 0
}

function formatIPv4(value) {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.')
}

function cidrInfo(text) {
  const raw = String(text).trim()
  const slash = raw.indexOf('/')
  const base = parseIPv4Int(slash === -1 ? raw : raw.slice(0, slash))
  if (base === null) throw new Error('Invalid IPv4 address')
  let prefix = slash === -1 ? 32 : Number(raw.slice(slash + 1))
  if (slash !== -1 && raw.slice(slash + 1).includes('.')) {
    const mask = parseIPv4Int(raw.slice(slash + 1))
    if (mask === null) throw new Error('Invalid subnet mask')
    let bits = 0
    let seenZero = false
    for (let index = 31; index >= 0; index -= 1) {
      if ((mask >>> index) & 1) {
        if (seenZero) throw new Error('Subnet mask is not contiguous')
        bits += 1
      } else seenZero = true
    }
    prefix = bits
  }
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error('Invalid prefix length')
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = (base & mask) >>> 0
  const broadcast = (network | (~mask >>> 0)) >>> 0
  const total = Math.pow(2, 32 - prefix)
  const hosts = prefix >= 31 ? total : Math.max(0, total - 2)
  return {
    cidr: formatIPv4(network) + '/' + prefix,
    address: formatIPv4(base),
    prefix,
    mask: formatIPv4(mask),
    wildcard: formatIPv4(~mask >>> 0),
    network: formatIPv4(network),
    broadcast: formatIPv4(broadcast),
    firstHost: formatIPv4(prefix >= 31 ? network : (network + 1) >>> 0),
    lastHost: formatIPv4(prefix >= 31 ? broadcast : (broadcast - 1) >>> 0),
    usableHosts: hosts,
    totalAddresses: total,
  }
}

function decodeJwt(token) {
  const parts = String(token).trim().split('.')
  if (parts.length < 2) throw new Error('Not a JWT (expected at least 2 dot-separated parts)')
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'))
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
  const result = { header, payload, signaturePresent: parts.length >= 3 && parts[2] !== '' }
  if (typeof payload === 'object' && payload !== null && typeof payload.exp === 'number') {
    result.expiresAt = new Date(payload.exp * 1000).toISOString()
    result.expired = payload.exp * 1000 <= Date.now()
  }
  result.note = 'Decoded only; the signature was not verified.'
  return JSON.stringify(result, null, 2)
}

function estimateTokens(text) {
  let cjk = 0
  let latin = 0
  let digits = 0
  let spaces = 0
  let punct = 0
  let astral = 0
  for (const char of text) {
    const code = char.codePointAt(0)
    if ((code >= 0x2e80 && code <= 0x9fff) || (code >= 0xf900 && code <= 0xfaff)
      || (code >= 0xff00 && code <= 0xffef) || (code >= 0xac00 && code <= 0xd7af)) cjk += 1
    else if (/[A-Za-z]/.test(char)) latin += 1
    else if (/[0-9]/.test(char)) digits += 1
    else if (/\s/.test(char)) spaces += 1
    else if (code > 0xffff) astral += 1
    else punct += 1
  }
  const count = Math.ceil(cjk * 0.9 + latin / 4.2 + digits / 2.5 + punct * 0.8 + spaces / 12 + astral * 2)
  const low = Math.min(count, Math.ceil(cjk * 0.55 + latin / 5 + digits / 3 + punct * 0.4 + astral * 1.2))
  const high = Math.max(count, Math.ceil(cjk * 1.25 + latin / 3.2 + digits / 2 + punct * 1.2 + astral * 3))
  return {
    chars: Array.from(text).length,
    bytes: Buffer.byteLength(text, 'utf8'),
    words: text.trim() === '' ? 0 : text.trim().split(/\s+/).length,
    lines: text === '' ? 0 : text.split('\n').length,
    cjk,
    estimatedTokens: count,
    range: { low, high },
    note: 'Heuristic estimate only, not a tokenizer result; actual counts vary by model.',
  }
}

/* -------------------------------------------------------------------- tool */

const TOOL = {
  name: 'zicode_toolbox',
  host: 'independent',
  description: 'Deterministic local developer utilities working on a text input. '
    + 'actions: transform (base64/base64url/url/html/unicode/hex encode or decode), '
    + 'hash (sha1/sha256/sha384/sha512/md5, optional HMAC key), '
    + 'cron_next (5 or 6 field cron: next ISO run times), cidr (IPv4 CIDR details), '
    + 'jwt_decode (decode only, no signature verification), token_estimate (rough LLM token count). '
    + 'It never reads files or session state.',
  parameters: {
    type: 'object',
    additionalProperties: false,
    properties: {
      action: {
        type: 'string',
        enum: ACTIONS,
        description: 'Which helper to run.',
      },
      input: {
        type: 'string',
        description: 'Text to transform/hash/estimate, cron expression, CIDR, or JWT depending on action.',
      },
      options: {
        type: 'object',
        additionalProperties: true,
        description: 'Action-specific options. transform: {mode, direction}. hash: {algorithm, key, encoding}. '
          + 'cron_next: {count, utc}. Other actions ignore options.',
      },
    },
    required: ['action', 'input'],
  },
  output: {
    schema: { type: 'string' },
    render: (_args, value) => [{ type: 'text', text: String(value) }],
  },
  async execute(args) {
    const action = String(args.action)
    if (action === 'transform') return transform(args)
    if (action === 'hash') return hash(args)
    if (action === 'cron_next') return cronNext(args)
    if (action === 'cidr') return JSON.stringify(cidrInfo(args.input), null, 2)
    if (action === 'jwt_decode') return decodeJwt(args.input)
    if (action === 'token_estimate') return JSON.stringify(estimateTokens(String(args.input)), null, 2)
    throw new Error('Unknown zicode_toolbox action: ' + action)
  },
}

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(TOOL))
}

/** Exposed for tests only; not part of the plugin API. */
export const __testing = { transform, hash, cronNext, cidrInfo, decodeJwt, estimateTokens, parseCron, nextCronRuns }
