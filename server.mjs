import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import './build.mjs';
const {default:worker}=await import('./dist/server/index.js');
const port=Number(process.env.PORT||4173);
const db=new DatabaseSync(process.env.SHOP_DB||'store.sqlite');
db.exec(readFileSync('drizzle/0000_shop.sql','utf8'));
const DB={prepare(sql){
  const stmt=db.prepare(sql);
  let args=[];
  return {bind(...values){args=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this},first(){return stmt.get(...args)},all(){return {results:stmt.all(...args)}},run(){return stmt.run(...args)}};
}};
createServer(async(req,res)=>{
  try{
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)){res.writeHead(403).end();return}
    const origin='http://'+req.headers.host;
    const body=[];let size=0;
    for await (const chunk of req){size+=chunk.length;if(size>810000){res.writeHead(413).end();return}body.push(chunk)}
    const request=new Request(origin+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined});
    const response=await worker.fetch(request,{DB,LOCAL_ADMIN:true});
    res.writeHead(response.status,Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error(e.message);res.writeHead(500).end()}
}).listen(port,'127.0.0.1',()=>console.log('Local shop and owner console: http://127.0.0.1:'+port));

