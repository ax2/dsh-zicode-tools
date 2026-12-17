// Integration smoke test: evaluates the Client module with a minimal React stub,
// runs `apply()` against a fake Cordis context, and renders every tool once.
// It does not emulate the browser or verify visuals.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const root = new URL('../', import.meta.url)
const captured = []
globalThis.window = {
  __ModuleLoader__: { load(spec) { captured.push(spec) } },
  dshDesktop: { keyboard: {} },
  innerWidth: 1280,
  innerHeight: 800,
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  setTimeout: (...args) => globalThis.setTimeout(...args),
  clearTimeout: (...args) => globalThis.clearTimeout(...args),
}
globalThis.document = {
  activeElement: null,
  documentElement: { lang: 'en' },
  addEventListener() {},
  removeEventListener() {},
  getElementById() { return null },
}

class ComponentStub {
  constructor(props) { this.props = props || {}; this.state = {} }
  setState() {}
}

const ReactStub = {
  createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
  Fragment: Symbol('Fragment'),
  Component: ComponentStub,
  useState: (value) => [typeof value === 'function' ? value() : value, () => {}],
  useRef: (value) => ({ current: value }),
  useEffect: () => {},
  useMemo: (factory) => factory(),
  useCallback: (fn) => fn,
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}

await import(new URL('client.js', root).href)
assert.equal(captured.length, 1, 'expected one module registration')
const spec = captured[0]
assert.equal(spec.id, 'dsh-zicode-tools')

const moduleExports = spec.factory((name) => {
  if (name === 'react') return ReactStub
  throw new Error('unexpected require ' + name)
})
for (const service of ['slots', 'locale', 'shortcuts']) {
  assert.ok(moduleExports.inject.includes(service), 'missing injected service ' + service)
}

const dictionaries = {}
const registrations = []
const ctx = {
  effect(fn, label) {
    const dispose = fn()
    if (typeof dispose !== 'function' && dispose !== undefined) throw new Error('effect ' + label + ' returned ' + typeof dispose)
    return () => {}
  },
  locale: {
    bind: (ns) => (key) => ns + ':' + key,
    register(ns, locale, dict) {
      if (dictionaries[locale] !== undefined) throw new Error('duplicate locale ' + locale)
      dictionaries[locale] = dict
      return () => {}
    },
  },
  shortcuts: {
    register(command) {
      registrations.push({ kind: 'shortcut', command })
      return () => {}
    },
  },
  slots: {
    inject(slot, callback) {
      callback()
      return () => {}
    },
    register(definition, component) {
      registrations.push({ kind: 'slot', definition, component })
      return () => {}
    },
  },
}
moduleExports.apply(ctx)

const shortcut = registrations.find((entry) => entry.kind === 'shortcut')
assert.ok(shortcut, 'shortcut not registered')
assert.equal(shortcut.command.id, 'zicode-tools.open')
assert.equal(shortcut.command.resolve({ modal: null, region: 'page', target: null }).status, 'handled')

const slots = registrations.filter((entry) => entry.kind === 'slot')
assert.equal(slots.length, 6, 'expected 6 slot registrations, got ' + slots.length)
const slotNames = slots.map((entry) => entry.definition.name).sort()
assert.deepEqual(slotNames, [
  'conversation.chat.selection-actions',
  'conversation.input.left',
  'settings.section',
  'settings.section.icon',
  'shell.overlay',
  'sidebar.footer.action',
].sort())
assert.equal(slots.find(entry => entry.definition.name === 'sidebar.footer.action').definition.id, 'zicode-tools')
assert.equal(slots.find(entry => entry.definition.name === 'shell.overlay').definition.name, 'shell.overlay')

const en = dictionaries.en
const zh = dictionaries.zh
assert.ok(en && zh, 'missing dictionaries')
const enKeys = Object.keys(en)
assert.deepEqual(enKeys.filter((key) => !(key in zh)), [], 'zh missing keys')
assert.deepEqual(Object.keys(zh).filter((key) => !(key in en)), [], 'zh extra keys')

// Every literal t('key') in our code must exist in both dictionaries. Dynamic
// keys (t('encode.' + id)) are checked by rendering below instead.
const clientSource = readFileSync(new URL('client.js', root), 'utf8')
const ourSource = clientSource.split('__ZCT_VENDOR_END__')[1]
const literalKeys = [...ourSource.matchAll(/\bt\('([^']+)'\)/g)].map(match => match[1])
const missingLiteral = [...new Set(literalKeys)].filter(key => !(key in en))
assert.deepEqual(missingLiteral, [], 'translation key used by code but missing: ' + missingLiteral.join(', '))

// Check all mode-driven encode.* keys that are built by concatenation.
for (const mode of ['base64', 'url', 'form', 'html', 'unicode', 'hex']) {
  assert.ok(('encode.' + mode) in en, 'missing encode.' + mode)
}
for (const flag of ['g', 'i', 'm', 's', 'u', 'y', 'd']) assert.ok(('regex.flag.' + flag) in en, 'missing regex flag ' + flag)

const t = (key) => (en[key] === undefined ? key : en[key])
const walk = (node, visit) => {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) { for (const child of node) walk(child, visit); return }
  if (typeof node !== 'object') return
  visit(node)
  if (Array.isArray(node.children)) walk(node.children, visit)
}
const findAll = (rootNode, predicate) => {
  const found = []
  walk(rootNode, (node) => { if (predicate(node)) found.push(node) })
  return found
}

const footer = slots.find((entry) => entry.definition.name === 'sidebar.footer.action')
const overlay = slots.find((entry) => entry.definition.name === 'shell.overlay')

const footerTree = footer.component({ wide: true, t })
const footerButtons = findAll(footerTree, (node) => node.type === 'button')
assert.equal(footerButtons.length, 1, 'footer expected 1 button')
assert.equal(footerButtons[0].props['aria-haspopup'], 'menu')

// Closing no longer unmounts the overlay (it keeps draft inputs); it hides it.
const closedTree = overlay.component({ t })
assert.ok(closedTree !== null, 'overlay should stay mounted while closed')
const closedBackdrop = findAll(closedTree, (node) => node.props.className === 'zct-backdrop')[0]
assert.equal(closedBackdrop.props.hidden, true, 'closed overlay backdrop should be hidden')

shortcut.command.resolve({ modal: null, region: 'page', target: null }).run()

const openOverlay = () => {
  const tree = overlay.component({ t })
  assert.ok(tree !== null, 'overlay did not open')
  const backdrop = findAll(tree, (node) => node.props.className === 'zct-backdrop')[0]
  assert.equal(backdrop.props.hidden, false, 'open overlay backdrop should be visible')
  const dialog = findAll(tree, (node) => node.props.role === 'dialog')
  assert.equal(dialog.length, 1, 'dialog missing')
  assert.equal(dialog[0].props['aria-modal'], 'true')
  assert.equal(findAll(tree, (node) => node.type === 'style').length, 1, 'stylesheet missing')
  return tree
}

const tabs = findAll(openOverlay(), (node) => node.props.role === 'tab')
assert.equal(tabs.length, 22, 'expected 20 tool tabs plus settings and about, got ' + tabs.length)

const firstTree = openOverlay()
const dialog = findAll(firstTree, (node) => node.props.role === 'dialog')[0]
assert.equal(dialog.props['data-shortcut-modal'], 'zicode-tools')

const header = findAll(firstTree, (node) => node.props.className === 'zct-head')[0]
assert.ok(header !== undefined, 'dialog header missing')
assert.equal(findAll(header, (node) => node.props.className === 'zct-kbd').length, 0,
  'the shortcut hint should live in the footer, not the header')
const footerEl = findAll(firstTree, (node) => node.props.className === 'zct-foot')[0]
assert.equal(findAll(footerEl, (node) => node.props.className === 'zct-kbd').length, 2,
  'footer should show the toggle shortcut next to Esc')

const styleText = String(findAll(firstTree, (node) => node.type === 'style')[0].children[0])
assert.ok(styleText.includes('--dsw-alias-button-primary-fill'), 'primary button should use the DSH fill token')
assert.ok(styleText.includes('--dsw-alias-label-primary-foreground'), 'primary button text should flip with the theme')
assert.ok(!styleText.includes('--dsw-alias-label-on-color'), 'label-on-color does not flip with the dark theme')
assert.ok(styleText.includes('.zct-backdrop[hidden]'), 'hidden overlay rule missing')

const panels = findAll(firstTree, (node) => node.props.className === 'zct-tool-panel')
assert.equal(panels.length, 22, 'expected 20 tool panels plus settings and about')
assert.equal(panels.filter((panel) => panel.props.hidden === true).length, 21, 'exactly one panel should be visible')

const isBoundary = (node) => typeof node.type === 'function' && node.type.name === 'ToolErrorBoundary'
const toolNodes = findAll(firstTree, (node) => typeof node.type === 'function' && node.props.t === t && !isBoundary(node))
assert.equal(toolNodes.length, 22, 'expected 20 tools plus settings and about panes, got ' + toolNodes.length)

const rendered = new Map()
for (const node of toolNodes) {
  const toolTree = node.type(node.props)
  assert.ok(toolTree !== null, 'tool rendered nothing')
  const size = findAll(toolTree, () => true).length
  assert.ok(size >= 3, 'tool tree suspiciously small: ' + node.type.name + ' (' + size + ')')
  rendered.set(node.type.name, toolTree)
}

const aboutNode = toolNodes.find((node) => node.type.name === 'AboutPane')
assert.ok(aboutNode !== undefined, 'about pane missing')
const aboutTree = aboutNode.type(aboutNode.props)
const aboutImage = findAll(aboutTree, (node) => node.type === 'img')[0]
assert.ok(aboutImage !== undefined && String(aboutImage.props.src).startsWith('data:image/jpeg;base64,'),
  'about pane is missing the bundled WeChat QR')
assert.ok(aboutTree.props.className.includes('zct-about'))

const isPrimary = (node) => (typeof node.props.className === 'string'
  && node.props.className.split(' ').includes('zct-btn-primary'))
  || (typeof node.type === 'function' && node.type.name === 'Btn' && node.props.primary === true)
const primaryCount = {}
for (const node of toolNodes) {
  primaryCount[node.type.name] = findAll(node.type(node.props), isPrimary).length
}
for (const name of ['JsonTool', 'EncodingTool', 'PasswordTool', 'UuidTool', 'CronTool', 'TableTool']) {
  assert.equal(primaryCount[name], 1, name + ' should have exactly one primary action, got ' + primaryCount[name])
}
for (const name of ['RegexTool', 'TimestampTool', 'ColorTool', 'AsciiTool', 'HashTool', 'DiffTool', 'UrlTool',
  'TextTool', 'JwtTool', 'SettingsPane', 'CidrTool', 'CurlTool', 'DotenvTool', 'TokensTool', 'QrTool']) {
  assert.equal(primaryCount[name], 0, name + ' should not have a primary action, got ' + primaryCount[name])
}
assert.equal(primaryCount.AboutPane, 1, 'AboutPane should have exactly one primary action (GitHub star)')
const aboutStar = findAll(aboutTree, isPrimary)[0]
assert.ok(String(aboutStar.props.href).includes('github.com/ax2/dsh-zicode-tools'))

const passwordPrimary = findAll(rendered.get('PasswordTool'), isPrimary)[0]
assert.ok(passwordPrimary.children.includes(t('common.generate')), 'generate should be the filled primary button')

const asciiTree = rendered.get('AsciiTool')
assert.equal(findAll(asciiTree, (node) => node.type === 'tr').length, 129,
  'expected 128 ASCII rows plus a header row')

// The Settings section reuses the same menu settings pane.
const settingsSection = slots.find(entry => entry.definition.name === 'settings.section')
const settingsTree = settingsSection.component({ t, close: () => {} })
const settingsPaneNode = findAll(settingsTree, (node) => typeof node.type === 'function' && node.type.name === 'SettingsPane')[0]
assert.ok(settingsPaneNode, 'settings section should reuse SettingsPane')
assert.ok(findAll(settingsPaneNode.type(settingsPaneNode.props), (node) => node.props.className === 'zct-settings').length === 1,
  'settings section should render the settings pane')

// Selection action hands text to a tool. Exercise the actual component.
const selection = slots.find(entry => entry.definition.name === 'conversation.chat.selection-actions')
let selectionRan = false
const selectionTree = selection.component({
  t,
  readText: () => '{"a":1}',
  clearSelection: () => { selectionRan = true },
  dismiss: () => {},
})
findAll(selectionTree, (node) => node.type === 'button')[0].props.onClick()
assert.equal(selectionRan, true, 'selection action should clear the selection')

for (let index = 0; index < tabs.length; index += 1) {
  findAll(openOverlay(), (node) => node.props.role === 'tab')[index].props.onClick()
  const selected = findAll(openOverlay(), (node) => node.props.role === 'tab' && node.props['aria-selected'] === true)
  assert.equal(selected.length, 1, 'expected one selected tab at ' + index)
}

const backdrop = findAll(openOverlay(), (node) => node.props.className === 'zct-backdrop')[0]
backdrop.props.onClick({ target: backdrop, currentTarget: backdrop })
const afterClose = overlay.component({ t })
assert.equal(findAll(afterClose, (node) => node.props.className === 'zct-backdrop')[0].props.hidden, true,
  'backdrop click did not close the overlay')

/* --------------------------------------------------------------- unit checks */

const T = moduleExports.__testing
assert.ok(T, 'missing __testing helpers')

// JSON sort keeps an own __proto__ key (the old bug).
const sortedProto = T.sortDeep(JSON.parse('{"__proto__":{"a":1},"z":2,"a":3}'))
assert.equal(Object.prototype.hasOwnProperty.call(sortedProto, '__proto__'), true)
assert.equal(JSON.stringify(sortedProto['__proto__']), '{"a":1}')

// Timestamp unit selection fixes the pre-1973 millisecond ambiguity.
assert.equal(T.parseTimestamp('86400000', 'ms').ms, 86400000)
assert.equal(T.parseTimestamp('86400000', 's').ms, 86400000 * 1000)
assert.equal(T.parseTimestamp('86400000', 'auto').ms, 86400000 * 1000)

const cidr = T.parseCidr('192.168.1.10/24')
assert.equal(cidr.network, '192.168.1.0')
assert.equal(cidr.broadcast, '192.168.1.255')
assert.equal(cidr.mask, '255.255.255.0')
assert.equal(cidr.hosts, '254')
assert.equal(T.parseCidr('10.0.0.9/31').hosts, '2')
assert.equal(T.parseCidr('10.0.0.9').hosts, '1')

assert.equal(T.convertEncoding('base64', 'encode', 'hello 世界').value, 'aGVsbG8g5LiW55WM')
assert.equal(T.convertEncoding('base64', 'decode', 'aGVsbG8g5LiW55WM').value, 'hello 世界')
assert.equal(T.convertEncoding('form', 'encode', 'a b&c').value, 'a+b%26c')
assert.equal(T.convertEncoding('form', 'decode', 'a+b%26c').value, 'a b&c')

const cron = T.parseCron('0 0 29 2 *')
assert.ok(cron && Array.isArray(cron.minute), 'cron leak parse failed')
assert.ok(Array.isArray(T.nextCronRuns(cron, 1, true)), 'leap-day cron should not throw')
assert.ok(T.parseCron('0 30 9 * JAN MON') !== null, 'month/weekday names should parse')
assert.ok(T.parseCron('*/10 * * * * *') !== null, '6-field cron should parse')
assert.equal(T.parseCron('bad').error, true)

assert.equal(T.diffLines('a\nb', 'a\nc', {}).filter(op => op.type === 'add').length, 1)
assert.ok(T.unifiedDiff(T.diffLines('a\nb', 'a\nc', {})).includes('@@ -1,2 +1,2 @@'))
assert.equal(T.diffLines('a\n\nb', 'a\nb', { ignoreBlank: true }).every(op => op.type === 'same'), true)

const sample = { name: 'Ada', tags: ['a', 'b'], nested: { ok: true }, count: 3 }
assert.deepEqual(T.parseYaml(T.jsonToYaml(sample)).value, sample)
assert.deepEqual(T.parseToml(T.jsonToToml({ name: 'Ada', nested: { ok: true }, list: [1, 2] })).value,
  { name: 'Ada', nested: { ok: true }, list: [1, 2] })
assert.equal(T.jsonToTs({ a: 1, b: 'x' }), 'type Root = { a: number; b: string }')
assert.deepEqual(T.queryJsonPath({ a: [{ b: 1 }, { b: 2 }] }, '$.a[*].b'), [1, 2])
assert.equal(T.queryJsonPath({ a: { b: 7 } }, '$.a.b')[0], 7)

const schemaErrors = []
T.validateJsonSchema({ a: 'x' }, { type: 'object', required: ['a', 'b'] }, '$', schemaErrors)
assert.equal(schemaErrors.length, 1)
const schemaOk = []
T.validateJsonSchema({ a: 1 }, { type: 'object', properties: { a: { type: 'number' } }, required: ['a'] }, '$', schemaOk)
assert.equal(schemaOk.length, 0)

const env = T.parseDotenv('A=1\nexport B="two words"\n# c\nC=3 # tail\nD=\'x\\ny\'\nA=2')
assert.equal(env.object.B, 'two words')
assert.equal(env.object.C, '3')
assert.equal(env.object.D, 'x\\ny')
assert.equal(env.object.A, '2')
assert.deepEqual(env.duplicates, ['A'])

const tableRows = T.parseMarkdownTable('| a | b |\n| --- | --- |\n| 1 | 2 |')
assert.deepEqual(tableRows, [['a', 'b'], ['1', '2']])
assert.equal(T.convertTable('md-csv', '| a | b |\n| --- | --- |\n| 1 | 2 |').value, 'a,b\n1,2')
assert.equal(T.convertTable('csv-md', 'a,b\n1,2').value.includes('| a'), true)

const curl = T.parseCurl('curl -X POST https://api.example.com/users -H "Content-Type: application/json" -d \'{"name":"Ada"}\'')
assert.equal(curl.method, 'POST')
assert.equal(curl.url, 'https://api.example.com/users')
assert.ok(T.curlToCode(curl, 'fetch').includes('await fetch("https://api.example.com/users"'))
assert.ok(T.curlToCode(curl, 'python').includes('requests.post'))

assert.equal(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(T.uuidv7()), true)
assert.equal(T.ulid().length, 26)
assert.equal(T.nanoId(21).length, 21)

assert.equal(T.estimateTokens('').count, 0) // client shape uses count
assert.equal(T.estimateTokens('hello world').count > 0, true)
assert.equal(T.estimateTokens('中文字符').cjk, 4)

assert.equal(T.VERSION, JSON.parse(readFileSync(new URL('package.json', root), 'utf8')).version)

const enMeta = JSON.parse(readFileSync(new URL('locale/en.json', root), 'utf8'))
const zhMeta = JSON.parse(readFileSync(new URL('locale/zh.json', root), 'utf8'))
for (const field of ['title', 'description', 'detail']) {
  assert.equal(typeof enMeta.meta[field], 'string')
  assert.equal(typeof zhMeta.meta[field], 'string')
}

console.log('ok — 20 tools + menu settings, ' + enKeys.length + ' dictionary keys, 6 slots, 1 shortcut')
