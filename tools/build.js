import { cp, mkdir, rm } from 'node:fs/promises'

// The published site is the source. Keep tooling and test output outside it.
await rm('dist', { recursive: true, force: true })
await mkdir('dist')
for (const path of ['index.html', 'templates', 'static']) {
  await cp(path, `dist/${path}`, { recursive: true })
}
