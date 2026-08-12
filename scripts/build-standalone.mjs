import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const distRoot = resolve(projectRoot, 'dist')
const distHtmlPath = resolve(distRoot, 'index.html')
const outputPath = resolve(projectRoot, 'speaker-cable-gauge-tool-standalone.html')

const distHtml = await readFile(distHtmlPath, 'utf8')
const scriptMatch = distHtml.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/)
const styleMatch = distHtml.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/)

if (!scriptMatch || !styleMatch) {
  throw new Error('未能从 dist/index.html 找到构建后的 JavaScript 或 CSS 资源')
}

const resolveAsset = (assetPath) =>
  resolve(distRoot, assetPath.replace(/^\//, ''))

const [script, style] = await Promise.all([
  readFile(resolveAsset(scriptMatch[1]), 'utf8'),
  readFile(resolveAsset(styleMatch[1]), 'utf8'),
])

// String.replace interprets `$&`, `$`` and similar tokens in replacement
// strings. Production bundles legitimately contain those sequences, so use
// callback replacements and also prevent an embedded closing script tag from
// terminating the inline module early.
const safeScript = script.replace(/<\/script/gi, '<\\/script')

const standaloneHtml = distHtml
  .replace(styleMatch[0], () => `<style>\n${style}\n</style>`)
  .replace(scriptMatch[0], () => `<script type="module">\n${safeScript}\n</script>`)
  .replace(
    '</head>',
    '    <meta name="application-name" content="音箱线径选择工具（单文件版）" />\n  </head>',
  )

await writeFile(outputPath, standaloneHtml, 'utf8')

console.log(`STANDALONE_CREATED ${outputPath}`)
