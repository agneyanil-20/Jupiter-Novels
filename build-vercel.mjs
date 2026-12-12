import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import path from 'node:path'

// The hosted demo uses browser storage and never sends customer data to a server.
const read = file => fs.readFileSync(file, 'utf8')
const out = 'dist/storefront'
const data = {
  hosted: true,
  products: JSON.parse(read('catalog.json')),
  shop: JSON.parse(read('contact.json')),
  media: {}
}
fs.mkdirSync(out, {recursive: true})
fs.cpSync('assets', out + '/assets', {recursive: true})
fs.copyFileSync('shop.css', out + '/shop.css')
const page = read('index.html').replace(
  '<link rel="stylesheet"',
  '<link rel="preload" as="image" href="assets/meadow.webp">\n<link rel="stylesheet"'
)
fs.writeFileSync(out + '/index.html', page)
const js = 'window.previewData = ' + JSON.stringify(data) + ';\n' + read('shop.js')
new vm.Script(js)
fs.writeFileSync(out + '/shop.js', js)
assert(page.includes('src="shop.js"'))
for (const file of ['index.html', 'shop.js', 'shop.css', 'assets/logo.png', 'assets/meadow.webp', ...data.products.map(p => p.image)]) {
  assert(fs.statSync(path.join(out, file)).size > 0, file)
}
console.log('Vercel storefront ready with', data.products.length, 'products')
