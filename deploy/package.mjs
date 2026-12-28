import { execFileSync } from 'node:child_process'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const cwd = 'dist/orbit-public'
const manifest = JSON.parse(readFileSync(join(cwd, '.vite/manifest.json'), 'utf8'))
const files = new Set(['index.html', '404.html', 'mark.svg', '_headers'])
for (const name of ['avatar', 'coffee', 'forest', 'lake', 'mountain', 'tent', 'trail'])
  files.add('images/' + name + '.jpg')
for (const chunk of Object.values(manifest)) {
  for (const file of [chunk.file, ...(chunk.css || [])]) {
    if (!/^assets\/[\w-]+\.(css|js)$/.test(file)) throw Error('需要人工检查新增资源')
    files.add(file)
  }
}
if (
  !manifest['index.html']?.isEntry ||
  !Object.values(manifest).some((chunk) => chunk.src === 'src/demo.ts')
)
  throw Error('缺少独立演示入口')
for (const file of ['404.html', '_headers'])
  copyFileSync(join('deploy/demo', file), join(cwd, file))
for (const file of files) {
  const text = readFileSync(join(cwd, file), 'utf8')
  if (
    /127\.0\.0\.1|localhost|\/api\/|data\/private|note-detail\?noteId=|\.sqlite|小红书监控/.test(
      text,
    )
  )
    throw Error('检测到本机服务引用 ' + file)
}
const zip = execFileSync('zip', ['-X', '-q', '-', ...files], { cwd, maxBuffer: 10000000 })
const release = 'dist/orbit-public-' + Date.now() + '.zip'
writeFileSync(release, zip, { flag: 'wx' })
console.log('演示站静态发布包', release, files.size, '个文件')
