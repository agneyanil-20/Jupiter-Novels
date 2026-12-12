const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(x,status=200)=>Response.json(x,{status,headers});
const bad=(message,status=400)=>json({error:message},status);
const valid=(x,n=100)=>typeof x==='string' && !!x.trim() && x.length<=n;
const statuses=['Received','Confirmed','Dispatched','Delivered','Cancelled'];
const keyPattern=/^[a-z0-9-]{2,64}$/;
async function catalog(db){
  const map=new Map(seed.map(p=>[p.id,p]));
  for(const row of (await db.prepare('SELECT content FROM products ORDER BY rowid').all()).results){
    const p=JSON.parse(row.content);map.set(p.id,p);
  }
  return [...map.values()];
}
async function settings(db){
  const row=await db.prepare("SELECT content FROM settings WHERE id='shop'").first();
  return row?JSON.parse(row.content):defaults;
}
async function api(request,env,path){
  const db=env.DB;
  const admin=env.LOCAL_ADMIN===true || !!(env.ADMIN_EMAIL && request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.ADMIN_EMAIL.toLowerCase());
  if(path.startsWith('/api/admin')&&!admin)return bad('Owner access required.',403);
  if(request.method==='GET'){
    if(path==='/api/store')return json({products:(await catalog(db)).filter(p=>p.active),shop:await settings(db),admin});
    if(path.startsWith('/api/photo/')){
      const r=await db.prepare('SELECT bytes FROM photos WHERE id=?').bind(path.slice(11)).first();
      return r?new Response(r.bytes,{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}}):bad('Image not found',404);
    }
    if(path==='/api/admin'){
      const rows=(await db.prepare('SELECT * FROM orders ORDER BY created DESC').all()).results;
      return json({products:await catalog(db),orders:rows.map(r=>({...JSON.parse(r.payload),id:r.id,created:r.created,status:r.status}))});
    }
    return bad('Page not found',404);
  }
  if(request.method!=='POST'||request.headers.get('content-type')!=='application/json'||request.headers.get('x-shop')!=='jupiter')return bad('Request not accepted.',403);
  if(request.headers.has('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return bad('Origin not allowed.',403);
  const limit=path==='/api/admin/product'?800000:12000;
  if(Number(request.headers.get('content-length'))>limit)return bad('Request too large.',413);
  const raw=await request.text();
  if(raw.length>limit)return bad('Request too large.',413);
  let b;try{b=JSON.parse(raw)}catch{return bad('Invalid data.')}
  if(!b||typeof b!=='object')return bad('Missing details.');
  if(path==='/api/order'){
    const {customer:c,items,id}=b;
    if(!/^[0-9a-f-]{36}$/.test(id)||!c||!['name','email','phone','address','city','state','pin'].every(k=>valid(c[k],k==='address'?300:120))||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)||!/^\d{10}$/.test(c.phone)||!/^\d{6}$/.test(c.pin))return bad('Check your contact details and delivery address.');
    if(!Array.isArray(items)||!items.length||items.length>100||new Set(items.map(i=>i?.id)).size!==items.length)return bad('Check your bag.');
    const products=await catalog(db),lines=[];
    for(const item of items){
      const p=products.find(p=>p.id===item?.id&&p.active);
      if(!p||p.price!==item.price||!Number.isInteger(item.qty)||item.qty<1||item.qty>20)return bad('The bag has changed. Refresh to check availability and prices.',409);
      lines.push({id:p.id,name:p.name,qty:item.qty,price:p.price});
    }
    const total=lines.reduce((n,i)=>n+i.price*i.qty,0);
    const payload=JSON.stringify({customer:c,items:lines,total});
    await db.prepare("INSERT OR IGNORE INTO orders VALUES(?,?,'Received',?)").bind(id,new Date().toISOString(),payload).run();
    const saved=await db.prepare('SELECT payload FROM orders WHERE id=?').bind(id).first();
    if(saved.payload!==payload)return bad('Order reference already used. Refresh to start again.',409);
    return json({id,total});
  }
  if(path==='/api/admin/settings'){
    if(!valid(b.email,120)||!/^[-.\w+]+@[\w.-]+\.\w+$/.test(b.email)||!/^\w[\w.]{0,29}$/.test(b.instagram))return bad('Enter a contact email and Instagram username.');
    await db.prepare("INSERT OR REPLACE INTO settings VALUES('shop',?)").bind(JSON.stringify({email:b.email,instagram:b.instagram})).run();
    return json({ok:true});
  }
  if(path==='/api/admin/order'){
    if(!statuses.includes(b.status)||!valid(b.id))return bad('Invalid order.');
    await db.prepare('UPDATE orders SET status=? WHERE id=?').bind(b.status,b.id).run();
    return json({ok:true});
  }
  if(path==='/api/admin/product'){
    let {id,name,category,tag,description,details,price,active,featured,image}=b;
    if(!valid(id)||!keyPattern.test(id)||!valid(name,80)||!valid(tag,35)||!valid(description,900)||!valid(details,400)||!Number.isInteger(price)||price<1||price>99999||!['calendars','greeting-cards'].includes(category))return bad('Check the product fields and price.');
    const current=(await catalog(db)).find(p=>p.id===id);
    if(typeof image==='string' && image.startsWith('data:image/webp;base64,')){
      let bytes;try{bytes=Uint8Array.from(atob(image.split(',')[1]),c=>c.charCodeAt(0))}catch{return bad('Invalid image.')}
      if(bytes.length>550000||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')return bad('Please choose a smaller photograph.');
      const key=crypto.randomUUID();
      await db.prepare('INSERT INTO photos VALUES(?,?)').bind(key,bytes.buffer).run();
      image='/api/photo/'+key;
    }else if(!current||!image||image!==current.image)return bad('Choose a product photo.');
    const product={id,name,category,tag,description,details,price,active:!!active,featured:!!featured,image};
    await db.prepare('INSERT OR REPLACE INTO products VALUES(?,?)').bind(id,JSON.stringify(product)).run();
    return json({ok:true});
  }
  return bad('Unknown operation.',404);
}
export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  try{
    if(path.startsWith('/api/'))return await api(request,env,path);
    const file=assets[path==='/'?'/index.html':path];
    if(!file)return new Response('Not found',{status:404});
    return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':file[0],'Cache-Control':path.startsWith('/assets/')?'public,max-age=86400':'no-cache','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; object-src 'none'; form-action 'self'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
  }catch(err){console.error(err.message);return bad('Could not save or load your changes. Please try again.',500)}
}};
