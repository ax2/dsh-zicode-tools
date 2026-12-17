// Embed the two browser-only QR libraries into client.js between the vendor
// markers. Client modules are loaded through window.__ModuleLoader__ as one
// file, so the libraries are inlined instead of imported at runtime.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const target = path.join(root, 'client.js')

function wrap(file, exportName) {
  const source = readFileSync(path.join(root, 'vendor', file), 'utf8')
  const lines = source.split(/\r?\n/).map(line => (line === '' ? '' : '      ' + line))
  return [
    '    ' + exportName + ' = (() => {',
    '      const module = { exports: {} };',
    '      const exports = module.exports;',
    ...lines,
    '      return module.exports && module.exports.default ? module.exports.default : module.exports',
    '    })()',
  ].join('\n')
}

function wrapSelf(file, exportName, globalName) {
  const source = readFileSync(path.join(root, 'vendor', file), 'utf8')
  const lines = source.split(/\r?\n/).map(line => (line === '' ? '' : '      ' + line))
  return [
    '    ' + exportName + ' = (() => {',
    '      const self = {};',
    ...lines,
    '      return self.' + globalName,
    '    })()',
  ].join('\n')
}

const block = [
  '    /* __ZCT_VENDOR_START__ */',
  wrap('qrcode-generator.js', 'const qrcode'),
  "    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']",
  wrapSelf('jsqr.js', 'const jsQR', 'jsQR'),
  '    /* __ZCT_VENDOR_END__ */',
].join('\n')

const client = readFileSync(target, 'utf8')
const start = client.indexOf('    /* __ZCT_VENDOR_START__ */')
const end = client.indexOf('    /* __ZCT_VENDOR_END__ */')
if (start === -1 || end === -1 || end < start) throw new Error('vendor markers not found in client.js')
const next = client.slice(0, start) + block + client.slice(end + '    /* __ZCT_VENDOR_END__ */'.length)
writeFileSync(target, next)
console.log('embedded vendor libraries into client.js (' + next.length + ' chars)')
