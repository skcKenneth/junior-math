// Use the same TeX engine as the shipped lesson editor.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '../../public')
const src = fs.readFileSync(path.join(root,'math-shared/formulas/authored-math.js'), 'utf8')
const math = vm.runInNewContext(src+';MathAuthoredMath')
let count = 0
const seen = new Set()
function verify(x, file) {
  if (Array.isArray(x)) return x.forEach(v=>verify(v,file))
  if (x && typeof x === 'object') return Object.values(x).forEach(v=>verify(v,file))
  if (typeof x !== 'string' || x.startsWith('data:image/')) return
  const parts = x.split('$')
  if (parts.length % 2 !== 1) throw Error(file + ' unpaired TeX ' + x)
  for (let i=1; i<parts.length; i+=2) {
    count++
    const tex = parts[i]
    if (seen.has(tex)) continue
    seen.add(tex)
    try {
      const rendered = math.render('\\('+tex+'\\)')
      if (!rendered.includes('class="katex"')) throw Error('No rendered math')
    } catch (error) {
      console.error(file, tex, error.message)
      process.exitCode = 1
    }
  }
}
const base = path.join(root, 'teacher')
for(const item of JSON.parse(fs.readFileSync(path.join(base,'catalog.json')))){
  verify(JSON.parse(fs.readFileSync(path.join(base, 'lessons', item.id+'.json'))),item.id)
}
console.log(count+' expressions / '+seen.size+' distinct formulas')
