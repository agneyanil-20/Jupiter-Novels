'use strict'
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),preview=window.previewData
const names={'calendars':'Calendars','greeting-cards':'Greeting Cards',shop:'All products'}
const money=n=>'₹'+n.toLocaleString('en-IN')
const escapeMap={'&':'&amp;','>':'&gt;','<':'&lt;','"':'&quot;',"'":'&#39;'}
const h=x=>String(x??'').replace(/[&<>"']/g,c=>escapeMap[c])
const pic=x=>h(preview?.media[x]||x)
const read=(k,def)=>{try{return JSON.parse(localStorage.getItem('jn:'+k))??def}catch{return def}}
function save(k,data){try{localStorage.setItem('jn:'+k,JSON.stringify(data))}catch{notify('Storage is full or unavailable. Changes will last until you close this page.')}}
let cart=read('bag',{}),products=[],shop,owner,adminData,route='',item='',selected={},search='',pendingId,timeout
let offline=preview&&(preview.hosted?{shop:preview.shop,products:preview.products,orders:[]}:read('preview',{shop:preview.shop,products:preview.products,orders:[]}))
async function request(url,data){
  if(preview){
    if(url==='store')return {products:offline.products.filter(p=>p.active),shop:offline.shop,admin:!preview.hosted}
    if(preview.hosted){
      if(url==='order')return {id:data.id}
      throw Error('Shop management is available in the local app.')
    }
    if(url==='admin')return offline
    if(url==='admin/settings')offline.shop=data
    if(url==='admin/product'){
      let i=offline.products.findIndex(p=>p.id===data.id)
      offline.products[i<0?offline.products.length:i]=data
    }
    if(url==='admin/order')offline.orders.find(o=>o.id===data.id).status=data.status
    if(url==='order')offline.orders.unshift({...data,customer:{name:'Preview order'},total:sum(),status:'Received',created:new Date().toISOString(),items:lines().map(p=>({name:p.name,price:p.price,qty:p.qty}))})
    save('preview',offline);return {id:data.id}
  }
  const res=await fetch('/api/'+url,data?{method:'POST',headers:{'Content-Type':'application/json','X-Shop':'jupiter'},body:JSON.stringify(data)}:{})
  let result=await res.json()
  if(!res.ok)throw Error(result.error||'Please try again.')
  return result
}
const icons={
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.5 5.5"/>',
 bag:'<path d="M4 7.5h16l1 14H3z"/><path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
 x:'<path d="m5 5 14 14M19 5 5 19"/>',
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.6" cy="6.5" r=".6" fill="currentColor"/>',
 heart:'<path d="M12 21C-8 7 7-2 12 7c5-9 20 0 0 14Z"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
}
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`
const iconButton=(k,label,act=k)=>`<button class="iconbtn" aria-label="${label}" data-act="${act}">${icon(k)}</button>`
const logo=()=>`<a href="#home" class="brand"><img alt="Jupiter Novels" src="${pic('assets/logo.png')}"></a>`
const links=()=>[['home','Home'],['calendars','Calendars'],['greeting-cards','Greeting Cards'],['about','About']].map(([k,label])=>`<a href="#${k}" ${route===k||route==='product'&&get(item)?.category===k?'aria-current="page"':''}>${label}</a>`).join('')
function shell(){
 $('header').innerHTML=`<div class="wrap bar">${iconButton('menu','Open menu')}${logo()}<nav aria-label="Main">${links()}</nav><div class="actions">${iconButton('search','Search products')}<button class="iconbtn" data-act="bag" aria-label="Shopping cart">${icon('bag')}<span class="count"></span></button></div></div>`
 badge()
 $('footer').innerHTML=`<div class="wrap"><div class="foot">${logo()}<nav aria-label="Footer">${links()}</nav><div class="contact"><a href="mailto:${h(shop.email)}">${h(shop.email)}</a><a href="https://www.instagram.com/${h(shop.instagram)}/" target="_blank" rel="noopener">${icon('instagram')} Instagram</a></div></div><div class="row fine"><span>© ${new Date().getFullYear()} Jupiter Novels</span>${owner?'<a href="#admin">Manage shop</a>':''}</div></div>`
}
const get=id=>products.find(p=>p.id===id)
const lines=()=>products.filter(p=>cart[p.id]>0).map(p=>({...p,qty:cart[p.id]}))
const sum=()=>lines().reduce((t,p)=>t+p.qty*p.price,0)
function badge(){
 let n=lines().reduce((t,p)=>t+p.qty,0)
 $('.count').textContent=n||''
 $('.count').parentElement.setAttribute('aria-label',`Shopping cart, ${n} items`)
}
function notify(msg){clearTimeout(timeout);$('#notice').textContent=msg;timeout=setTimeout(()=>$('#notice').textContent='',4000)}
const star=`<svg viewBox="0 0 40 48" aria-hidden="true"><path fill="currentColor" d="M21 0Q22 20 40 23Q24 24 20 48Q18 26 0 24Q18 21 21 0"/></svg>`
function hero(){return `<section class="hero">
 <div class="art">
 <img src="${pic('assets/meadow.webp')}" alt="A girl offers a heart-shaped note to a blushing boy in a meadow of daisies." fetchpriority="high">
 <svg aria-hidden="true" class="brush" preserveAspectRatio="none" viewBox="0 0 300 600">
 <defs><filter id="paper" x="-30%" y="-20%" width="160%" height="140%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".05 .065" numOctaves="4" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="60" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2"/></filter></defs>
 <path fill="currentColor" filter="url(#paper)" d="M-60 -80H252 Q218 12 182 51 C124 114 144 169 108 241 S118 355 82 420 S52 494 22 535 L-10 675 H-60Z"/>
 </svg></div>
 <div class="wrap herowrap">
 <div class="copy"><div class="spark">${star}${star}</div>
 <h1>Stories in<br>Every <em>Season<svg viewBox="0 0 268 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16C55 2 206 -3 264 10C198 4 69 10 4 19Z" fill="currentColor"/></svg></em></h1>
 <p>Thoughtfully illustrated calendars and greeting cards that add a little more joy to your everyday moments.</p>
 <a class="primary" href="#collection">Explore Collection</a></div></div>
 <svg class="plane" aria-hidden="true" viewBox="0 0 200 104" fill="none"><path d="M3 94C20 61 73 89 87 59C102 26 50 44 72 64C89 80 126 50 138 34" stroke="#557889" stroke-dasharray="4 6" stroke-width="1.7" stroke-linecap="round"/><path d="M134 21L193 5L160 52L154 35Z" fill="#f26a7e"/><path d="M154 35L193 5L146 30L147 46Z" fill="#c83d60"/><path d="M147 46L154 35L157 40Z" fill="#a12848"/></svg>
 </section>`}
function categories(){
 return `<section id="collection" aria-label="Shop by category" class="wrap categories">${['calendars','greeting-cards'].map((cat,i)=>{
 const p=products.find(p=>p.category===cat)
 return `<a href="#${cat}" class="category ${i?'pink':'blue'}">
 ${p?`<div class="catphoto"><img src="${pic(p.image)}" alt=""></div>`:''}
 <div><h2>${names[cat]}</h2><p>${i?'Small cards. Big feelings.':'Make every month a little more memorable.'}</p><span class="textlink">Shop ${names[cat]}</span></div></a>`
 }).join('')}</section>`
}
function card(p){
 return `<article class="product"><a href="#product/${p.id}"><div class="photo"><img loading="lazy" src="${pic(p.image)}" alt="${h(p.name)} ${names[p.category].slice(0,-1)}"></div><div class="meta">${p.category==='calendars'?'Desk Calendar':'Greeting Card'}</div><h3>${h(p.name)}</h3></a><div class="row price"><span>${money(p.price)}</span><button class="outline" data-add="${p.id}">Add to Cart</button></div></article>`
}
const grid=list=>`<div class="grid">${list.map(card).join('')}</div>`
function story(){
 return `<section class="story" id="about"><span class="tiny">${star}</span><h2>A Little Universe of<br><em>Thoughtful Creations</em></h2><p>At Jupiter Novels, we draw the little things we want to remember. A cottage at the end of a winding path. A friend turning up with cake. A shy smile when a note changes hands.</p><p>We turn those everyday stories into calendars for your desk and cards for the people you miss. Our illustrations start the story. You finish it in your own handwriting.</p></section>`
}
function home(){
 let list=products.filter(p=>p.featured)
 return hero()+categories()+`<section class="wrap feature"><div class="row head"><h2>${list.length?'Featured Products':'Our Collection'}</h2><a class="textlink" href="#shop">View all</a></div>${grid(list.length?list:products.slice(0,4))}</section>`+story()
}
const options=(pairs,value)=>pairs.map(([key,label])=>`<option value="${h(key)}" ${key===value?'selected':''}>${h(label)}</option>`).join('')
const selector=(k,label,pairs)=>`<select aria-label="${label}" data-filter="${k}">${options(pairs,selected[k])}</select>`
function listing(){
 const list=products.filter(p=>route==='shop'||route===p.category)
 const tags=[...new Set(list.map(p=>p.tag))]
 let shown=list.filter(p=>(!selected.cat||selected.cat===p.category)&&(!selected.tag||selected.tag===p.tag))
 if(selected.sort)shown.sort((a,b)=>(a.price-b.price)*(selected.sort==='low'?1:-1))
 return `<section class="wrap page"><h1>${names[route]}</h1><div class="filters">${
 route==='shop'?selector('cat','Product category',[['','All categories'],['calendars','Calendars'],['greeting-cards','Greeting Cards']]):selector('tag','Filter by theme',[['',route==='calendars'?'All themes':'All occasions'],...tags.map(t=>[t,t])])}
 ${selector('sort','Sort products',[['','Recommended'],['low','Price: low to high'],['high','Price: high to low']])}<span>${shown.length} ${shown.length===1?'product':'products'}</span></div>
 ${shown.length?grid(shown):'<p>No products available yet. <a class="textlink" href="#shop">All products</a></p>'}</section>`
}
const quantity=(id,n)=>`<div class="quantity"><button aria-label="Decrease quantity" data-step="-1" data-id="${id}" ${n<=1?'disabled':''}>−</button><output>${n}</output><button aria-label="Increase quantity" data-step="1" data-id="${id}" ${n>=20?'disabled':''}>+</button></div>`
let qty=1
function detail(p){
 if(!p)return empty('This product is unavailable')
 return `<section class="wrap page"><a class="textlink" href="#${p.category}">${names[p.category]}</a><div class="detail"><img src="${pic(p.image)}" alt="${h(p.name)}"><div><h1>${h(p.name)}</h1><strong>${money(p.price)}</strong><p>${h(p.description)}</p><p>${h(p.details)}</p><div class="buy">${quantity('detail',qty)}<button data-add="${p.id}" class="primary">Add to Cart</button></div><p class="sub">Free delivery within India · Cash on delivery</p></div></div><h2>You may also like</h2>${grid(products.filter(q=>q.id!==p.id).slice(0,4))}</section>`
}
const empty=title=>`<div class="empty"><h2>${title}</h2><a class="primary" href="#shop">Explore Collection</a></div>`
function openPanel(title,markup,type){
 modal.className=type
 modal.innerHTML=`<div class="row paneltop"><h2 id="dialogTitle">${title}</h2>${iconButton('x','Close','close')}</div>${markup}`
 if(!modal.open)modal.showModal()
}
function bag(){
 openPanel('Shopping Cart',!lines().length?empty('Your cart is empty'):`<div class="bagitems">${lines().map(p=>`<div class="bagrow"><a href="#product/${p.id}"><img src="${pic(p.image)}" alt="${h(p.name)}"></a><div><div class="row"><a href="#product/${p.id}">${h(p.name)}</a><span>${money(p.price*p.qty)}</span></div><div class="row">${quantity(p.id,p.qty)}<button class="textlink" data-remove="${p.id}">Remove</button></div></div></div>`).join('')}</div><div class="bagfoot"><div class="row"><strong>Subtotal</strong><strong>${money(sum())}</strong></div><p class="sub">Free delivery within India</p><a class="primary" href="#checkout">Checkout</a><button data-act="close" class="textlink">Continue shopping</button></div>`,'drawer')
}
function change(id,n){
 if(n>20){notify('Limit of 20 per product.');return}
 if(n>0)cart[id]=n;else delete cart[id]
 save('bag',cart);badge();pendingId=null
 if(route==='checkout'){
  const f=$('#order'),fields=f?new FormData(f):[]
  main.innerHTML=checkout()
  if($('#order'))for(const [k,v] of fields)$('#order').elements.namedItem(k).value=v
 }
 bag()
}
function results(){
 const q=search.toLowerCase().trim().split(/\s+/)
 const matches=products.filter(p=>q.every(w=>`${p.name} ${p.tag} ${names[p.category]} ${p.description} ${p.details}`.toLowerCase().includes(w)))
 $('#results').innerHTML=matches.length?matches.map(p=>`<a class="result" href="#product/${p.id}"><img src="${pic(p.image)}" alt=""><span>${h(p.name)}<small>${names[p.category]}</small></span><span>${money(p.price)}</span></a>`).join(''):'<p>No matches. Try “birthday” or “calendar”.</p>'
}
const field=(name,label,v='',attrs='')=>`<label>${label}<input name="${name}" value="${h(v)}" required ${attrs}></label>`
function checkout(){
 if(!lines().length)return empty('Your cart is empty')
 pendingId??=crypto.randomUUID()
 return `<section class="wrap page"><h1>Checkout</h1><div class="checkout"><form id="order"><h2>Delivery details</h2>
 ${preview?'<p class="note">Preview checkout. Use sample details. No order will be sent.</p>':''}
 <div class="fields">${field('name','Full name','','autocomplete="name" maxlength="120"')}${field('email','Email','','type="email" autocomplete="email" maxlength="120"')}${field('phone','Phone number','','type="tel" autocomplete="tel-national" inputmode="numeric" pattern="[0-9]{10}" placeholder="10 digits"')}${field('pin','PIN code','','autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{6}" placeholder="6 digits"')}<label class="wide">Street address<textarea required name="address" autocomplete="street-address" maxlength="300"></textarea></label>${field('city','City','','autocomplete="address-level2"')}${field('state','State / Union territory','','autocomplete="address-level1"')}</div>
 <h2>Cash on delivery</h2><p>Pay ${money(sum())} when your order arrives. Delivery is available within India.</p>
 <p role="alert"></p><button class="primary">${preview?'Place test order':'Place order'}</button></form>
 <aside><div class="row"><h2>Your order</h2><button data-act="bag" class="textlink">Edit cart</button></div>
 ${lines().map(p=>`<div class="result"><img src="${pic(p.image)}" alt=""><span>${h(p.name)} × ${p.qty}</span><span>${money(p.price*p.qty)}</span></div>`).join('')}<p class="row">Delivery <span>Free</span></p><div class="row"><strong>Total</strong><strong>${money(sum())}</strong></div></aside></div></section>`
}

const statuses=['Received','Confirmed','Dispatched','Delivered','Cancelled']
function admin(){
 const {orders,products:all}=adminData
 return `<section class="wrap page admin"><h1>Manage shop</h1>${preview?'<p class="note">Preview changes stay in this browser only. Test orders omit personal details.</p>':''}
 <nav class="filters"><a class="textlink" href="#admin">Products</a><a class="textlink" href="#admin/orders">Orders (${orders.length})</a><a class="textlink" href="#admin/contact">Contact</a></nav>
 ${item==='orders'?orders.map(o=>`<details><summary>${new Date(o.created).toLocaleDateString('en-IN')} · ${h(o.customer.name)} · ${money(o.total)} · ${h(o.status)}</summary><p>JN-${h(o.id.slice(0,8).toUpperCase())} · Cash on delivery</p>
 <p>${['email','phone','address','city','state','pin'].map(k=>h(o.customer[k])).filter(Boolean).join(' · ')}</p>${o.items.map(i=>`<p>${h(i.name)} × ${i.qty} · ${money(i.price*i.qty)}</p>`).join('')}
 <form class="statusform"><input type="hidden" name="id" value="${o.id}"><select aria-label="Order status" name="status">${options(statuses.map(s=>[s,s]),o.status)}</select><button class="outline">Update status</button><p role="alert"></p></form></details>`).join('')||'<p>No orders yet.</p>':item==='contact'?`<form id="contact">${field('email','Contact email',shop.email,'type="email"')}${field('instagram','Instagram username without @',shop.instagram,'pattern="[a-zA-Z0-9_.]{1,30}"')}<p role="alert"></p><button class="primary">Save contact details</button></form>`:
 `<button data-edit="new" class="primary">New product</button>${all.map(p=>`<div class="result"><img src="${pic(p.image)}" alt=""><span>${h(p.name)} · ${money(p.price)}<small>${!p.active?'Hidden':p.featured?'Featured':names[p.category]}</small></span><button class="outline" data-edit="${p.id}">Edit</button></div>`).join('')}`}</section>`
}
function editor(id){
 const p=adminData.products.find(p=>p.id===id)||{id:crypto.randomUUID(),active:true}
 openPanel(id==='new'?'New product':'Edit product',`<form id="editor"><input type="hidden" name="id" value="${p.id}">
 <label>Product photo${p.image?`<img id="current" width="96" src="${pic(p.image)}" alt="">`:''}<input name="photo" type="file" accept="image/png,image/jpeg,image/webp" ${p.image?'':'required'}></label>
 ${field('name','Product name',p.name,'maxlength="80"')}
 <div class="fields"><label>Category<select name="category">${options([['calendars','Calendars'],['greeting-cards','Greeting Cards']],p.category)}</select></label>
 ${field('price','Price in ₹',p.price,'type="number" min="1" max="99999"')}${field('tag','Theme or occasion',p.tag,'maxlength="35"')}</div>
 <label>Description<textarea name="description" required maxlength="900">${h(p.description)}</textarea></label><label>Size and materials<textarea name="details" required maxlength="400">${h(p.details)}</textarea></label>
 <label class="check"><input name="active" type="checkbox" ${p.active?'checked':''}> Show in shop</label>
 <label class="check"><input name="featured" type="checkbox" ${p.featured?'checked':''}> Feature on homepage</label>
 <p role="alert"></p><button class="primary">Save product</button></form>`,'editor')
}
async function resize(file){
 if(file.size>15000000)throw Error('Choose a file below 15 MB.')
 const source=await createImageBitmap(file),canvas=document.createElement('canvas')
 const scale=Math.min(1,1200/Math.max(source.width,source.height))
 canvas.width=source.width*scale;canvas.height=source.height*scale
 canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);source.close()
 let image=canvas.toDataURL('image/webp',.86)
 if(image.length>720000)image=canvas.toDataURL('image/webp',.66)
 if(image.length>720000||!image.startsWith('data:image/webp'))throw Error('Choose a smaller PNG, JPG or WebP image in a WebP-compatible browser.')
 return image
}
async function sync(){
 const data=await request('store')
 products=data.products;shop=data.shop;owner=data.admin
 shell()
}
let turn=0
async function render(){
 const n=++turn
 if(modal.open)modal.close()
 ;[route,item]=location.hash.slice(1).split('/')
 route||='home';qty=1;selected={}
 shell()
 try{
  let content
  if(route==='admin'&&owner){
    adminData=await request('admin')
    if(n!==turn)return
    content=admin()
  }else if(Object.hasOwn(names,route))content=listing()
  else if(route==='checkout')content=checkout()
  else if(route==='product')content=detail(get(item))
  else content=home()
  main.innerHTML=content
  document.title=({home:'Stories in Every Season',collection:'Collection',about:'About',checkout:'Checkout',admin:'Manage shop',product:get(item)?.name,...names}[route]||'Shop')+' | Jupiter Novels'
  main.focus({preventScroll:true})
  if(route==='collection'||route==='about')$('#'+route).scrollIntoView()
  else scrollTo(0,0)
 }catch(e){main.innerHTML=`<div class="empty">${h(e.message)} <button class="outline" data-act="retry">Retry</button></div>`}
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target,btn=f.querySelector('button'),err=f.querySelector('[role=alert]')
 if(!err||btn.disabled)return
 btn.disabled=true;err.textContent=''
 try{
  let data=Object.fromEntries(new FormData(f))
  for(const k of Object.keys(data))if(typeof data[k]==='string')data[k]=data[k].trim()
  if(f.id==='order'){
    const total=sum(),result=await request('order',{id:pendingId,customer:data,items:lines().map(({id,price,qty})=>({id,price,qty}))})
    cart={};pendingId=null;save('bag',cart);badge()
    if(modal.open)modal.close()
    main.innerHTML=`<div class="empty done">${icon('check')}<h1>${preview?'Test order complete':'Thank you for your order!'}</h1><p>JN-${h(result.id.slice(0,8).toUpperCase())} · ${money(total)}</p><p>${preview?'No order or payment was sent.':'Your order has been received. Pay on delivery.'}</p><a href="#home" class="primary">Back to home</a></div>`;scrollTo(0,0);main.focus();return
  }
  if(f.id==='editor'){
    data.image=data.photo.size?await resize(data.photo):adminData.products.find(p=>p.id===data.id)?.image
    delete data.photo
    data.price=Number(data.price);data.featured=!!data.featured;data.active=!!data.active
    await request('admin/product',data)
  }else await request(f.id==='contact'?'admin/settings':'admin/order',data)
  await sync();await render();notify('Changes saved')
 }catch(ex){err.textContent=ex.message}finally{btn.disabled=false}
})
document.addEventListener('change',e=>{
 const key=e.target.dataset.filter
 if(key){selected[key]=e.target.value;main.innerHTML=listing();$(`[data-filter="${key}"]`).focus({preventScroll:true})}
})
document.addEventListener('click',e=>{
 if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left){modal.close();return}
 let a=e.target.closest('a')
 if(a){
  if(modal.open)modal.close()
  if(a.hash&&a.hash===location.hash){e.preventDefault();render()}
  return
 }
 const button=e.target.closest('button')
 if(!button)return
 const {act,add,step,id,remove,edit}=button.dataset
 if(edit)return editor(edit)
 if(add)return change(add,(cart[add]||0)+(route==='product'&&item===add?qty:1))
 if(remove)return change(remove,0)
 if(step){
  if(id==='detail'){qty=Math.max(1,Math.min(20,qty+Number(step)));button.parentElement.outerHTML=quantity('detail',qty);$(`[data-step="${step}"]`).focus({preventScroll:true})}
  else{const scroll=$('.bagitems').scrollTop;change(id,cart[id]+Number(step));$('.bagitems').scrollTop=scroll;modal.querySelector(`[data-id="${id}"][data-step="${step}"]`)?.focus({preventScroll:true})}
 }
 if(act==='retry')start()
 if(act==='close')modal.close()
  if(act==='menu')openPanel('Menu',`<nav>${links()}</nav>`,'drawer menu')
 if(act==='bag')bag()
 if(act==='search'){
  search='';openPanel('Search',`<input aria-label="Search products" type="search" placeholder="Search calendars and cards…" autofocus><div id="results"></div>`,'drawer')
  const input=modal.querySelector('input');input.oninput=()=>{search=input.value;results()};results();input.focus()
 }
})
async function start(){
 try{await sync();await render()}catch{main.innerHTML='<div class="empty"><h2>The shop could not load</h2><button class="primary" data-act="retry">Try again</button></div>'}
}
window.addEventListener('hashchange',render)
start()
