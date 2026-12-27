// Проверка относительных ссылок и изображений в Markdown. Node.js 18+.
// Запуск из корня портфолио командой node check-links.mjs
import { readdir, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'

const files = new Set()

async function scan(dir = '') {
  for (const entry of await readdir(dir || '.', { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const name = posix.join(dir, entry.name)
    if (entry.isDirectory()) await scan(name)
    if (entry.isFile()) files.add(name)
  }
}

await scan()
const pages = [...files].filter(name => /\.md$/i.test(name))
let checked = 0
let missing = 0

for (const name of pages) {
  const text = await readFile(join(...name.split('/')), 'utf8')
  let fence = ''
  for (const [index, line] of text.split('\n').entries()) {
    const delim = line.trimStart().match(/^(?:```|~~~)/)?.[0]
    if (delim && (!fence || delim === fence)) {
      fence = fence ? '' : delim
      continue
    }
    if (fence) continue
    // В портфолио используются обычные ссылки [текст](путь) без вложенных скобок.
    for (const match of line.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      const raw = match[1].split(/[?#]/)[0]
      if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(raw)) continue
      checked++
      let target
      try {
        target = posix.join(posix.dirname(name), decodeURIComponent(raw))
      } catch {
        target = null
      }
      if (!target || !files.has(target)) {
        console.error(`${name}:${index + 1}  ${raw}`)
        missing++
      }
    }
  }
}

console.log(`Страниц — ${pages.length}. Локальных ссылок — ${checked}. Ошибок — ${missing}.`)
if (missing || !pages.length) process.exitCode = 1
