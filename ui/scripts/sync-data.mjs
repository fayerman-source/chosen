// Copies the real Arena + audit results from ../arena into src/data so the UI works offline.
// Run: npm run sync-data
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..', '..', 'arena')
const runs = path.join(root, 'results', 'run2_n30')
const out = path.resolve(import.meta.dirname, '..', 'src', 'data')
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))

const variants = {}
for (const f of fs.readdirSync(runs)) {
  const m = f.match(/^arena_(.+)\.json$/)
  if (m) variants[m[1]] = read(path.join(runs, f))
}
const proposal = fs.existsSync(path.join(runs, 'proposal.json')) ? read(path.join(runs, 'proposal.json')) : null
fs.writeFileSync(path.join(out, 'arena.json'), JSON.stringify({ variants, proposal }, null, 1))

const audit = read(path.join(root, 'results', 'audit.json'))
audit.rows = audit.rows.map(({ answer: _answer, ...r }) => r)
fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify(audit, null, 1))

for (const f of ['stores.json', 'personas.json']) fs.copyFileSync(path.join(root, 'data', f), path.join(out, f))
console.log('synced', Object.keys(variants).join(', '), '+ audit, stores, personas')
