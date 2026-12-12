import './build.mjs'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import vm from 'node:vm'
const {default:worker}=await import('./dist/server/index.js')
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_shop.sql','utf8'))
const DB={prepare(sql){
  const stmt=db.prepare(sql)
  let args=[]
  return {bind(...values){args=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this},first(){return stmt.get(...args)},all(){return {results:stmt.all(...args)}},run(){return stmt.run(...args)}}
}}
const call=async(path,data,owner=false)=>{
 const headers={'content-type':'application/json','x-shop':'jupiter'}
 if(owner)headers['oai-authenticated-user-email']='owner@example.com'
 return worker.fetch(new Request('https://example.com/'+path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined}),{DB,ADMIN_EMAIL:'owner@example.com'})
}
const get=async(path,owner)=>(await call(path,null,owner)).json()
const store=await get('api/store')
assert.equal(store.admin,false)
assert.equal(store.products.length,8)
for(const path of ['', 'shop.css','shop.js','assets/logo.png','assets/meadow.webp',...store.products.map(p=>p.image)]){
 const r=await call(path);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path||"index.html"))
}
assert.equal((await call('api/admin')).status,403)
assert.equal((await call('api/admin/product',{})).status,403)
const p=store.products[0],o={customer:{name:'Demo',phone:'9000000000',email:'test@example.com',pin:'000000',address:'Demo',city:'Test',state:'Test'},items:[{id:p.id,qty:2,price:p.price}],id:crypto.randomUUID()}
for(const change of [{price:1},{qty:0},{qty:22},{qty:1.1},{id:'unknown'}]){
 assert.equal((await call('api/order',{...o,items:[{...o.items[0],...change}]})).status,409)
}
assert.equal((await call('api/order',{...o,customer:{}})).status,400)
for(let i=0;i<2;i++)assert.equal((await (await call('api/order',o)).json()).total,p.price*2)
assert.equal((await get('api/admin',true)).orders.length,1)
await call('api/admin/order',{id:o.id,status:'Delivered'},true)
assert.equal((await get('api/admin',true)).orders[0].status,'Delivered')
const bytes=fs.readFileSync(p.image)
assert.equal((await call('api/admin/product',{...p,price:499,image:'data:image/webp;base64,'+bytes.toString('base64')},true)).status,200)
const edit=(await get('api/store')).products[0]
assert.equal(edit.price,499)
assert.deepEqual(Buffer.from(await (await call(edit.image.slice(1))).arrayBuffer()),bytes)
await call('api/admin/product',{...edit,active:false},true)
assert.equal((await get('api/store')).products.length,7)
assert.equal((await call('api/order',o)).status,409)
await call('api/admin/settings',{email:'orders@example.com',instagram:'demo'},true)
assert.equal((await get('api/store')).shop.instagram,'demo')
console.log('Passed media, catalog, owner permissions, order validation, price checks, duplicate submission, status, photo upload, hiding and contact edits')
const nodes={},handlers={}
const querySelector=s=>nodes[s]??={innerHTML:'',focus(){},scrollIntoView(){},parentElement:{setAttribute(){}},showModal(){this.open=true},close(){this.open=false}}
const context=vm.createContext({FormData:class extends FormData {constructor(){super()}},window:{previewData:{...store,media:{}},addEventListener(){}},location:{hash:''},crypto,scrollTo(){},document:{querySelector,addEventListener(k,v){handlers[k]=v}},localStorage:{getItem(){return null},setItem(){}},setTimeout,clearTimeout})
const run=source=>vm.runInContext(source,context)
run(fs.readFileSync('shop.js','utf8'))
await run('start()')
const page=()=>nodes.main.innerHTML
assert.match(page(),/Stories in/)
assert.equal((page().match(/data-add=/g)||[]).length,4)
for(const [path,word] of [['#calendars','Coastal Days'],['#greeting-cards','Birthday Bear'],['#product/love-you','Love You'],['#admin','New product'],['#admin/contact','Contact email']]){
 context.location.hash=path;await run('render()');assert.ok(page().includes(word),path)
}
context.location.hash='#greeting-cards';await run('render()')
assert.ok(!run("selected.tag='Birthday';listing()").includes('Love You'))
run("search='birthday';results()")
assert.match(nodes['#results'].innerHTML,/Birthday Bear/)
run("change('love-you',2)")
assert.equal(run('sum()'),298)
context.location.hash='#checkout';await run('render()');assert.match(page(),/298/)
assert.match(page(),/Place test order/)
run("change('love-you',0)")
assert.equal(run("sum()"),0)
console.log('Passed storefront templates, category filtering, detail page, search, cart totals, checkout and admin views')




