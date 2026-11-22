/** Static-file server only. No accounts, APIs, database, uploads, or outbound requests. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=fs.realpathSync(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC=path.join(ROOT,'public');
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'distribution.json'),'utf8'));
const allow=new Set(manifest.files.filter(p=>p.startsWith('public/')).map(p=>'/'+p.slice(7)));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp3':'audio/mpeg'};
const port=Number(process.env.PORT??4175),host=process.env.SDO_HOST||'127.0.0.1',remote=host!=='127.0.0.1';
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid PORT.');
if(!['127.0.0.1','0.0.0.0'].includes(host))throw new Error('SDO_HOST must be 127.0.0.1 or 0.0.0.0.');
const hosts=(process.env.SDO_ALLOWED_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
if(remote&&(process.env.SDO_ALLOW_REMOTE!=='1'||!hosts.length||hosts.some(x=>!/^[a-z0-9.-]+$/.test(x))))throw new Error('Remote mode requires SDO_ALLOW_REMOTE=1 and explicit SDO_ALLOWED_HOSTS hostnames. See docs/cloud-hosting.md.');
const server=http.createServer((req,res)=>{
  const headers={
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
    'Cross-Origin-Resource-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()',
    // Existing original UI uses inline handlers/styles. No eval and no connections are allowed.
    'Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; font-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  };
  for(const[k,v]of Object.entries(headers))res.setHeader(k,v);
  function fail(code,text){res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8'});res.end(req.method==='HEAD'?'':text);}
  const actual=server.address()?.port,requestHost=String(req.headers.host||'').toLowerCase();
  if(remote?!hosts.includes(requestHost.replace(/:\d+$/,'')):![`127.0.0.1:${actual}`,`localhost:${actual}`].includes(requestHost))return fail(403,'Host not allowed.');
  if(req.headers['sec-fetch-site']==='cross-site')return fail(403,'Cross-site request blocked.');
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return fail(405,'Read-only server.');}
  let name;
  try{name=decodeURIComponent(String(req.url||'/').split('?')[0]);if(name.includes('\\')||name.includes('\0')||name.split('/').some(p=>p==='.'||p==='..'))return fail(400,'Bad path.');if(name==='/'||name==='/game-tab.html')name='/index.html';}catch{return fail(400,'Bad path.');}
  if(!allow.has(name))return fail(404,'Not found.');
  const file=path.join(PUBLIC,name.slice(1));let stat;
  try{if(fs.realpathSync(file)!==file||!(stat=fs.lstatSync(file)).isFile())return fail(404,'Not found.');}catch{return fail(404,'Not found.');}
  const type=types[path.extname(file).toLowerCase()];if(!type)return fail(404,'Not found.');
  res.setHeader('Content-Type',type);res.setHeader('Accept-Ranges','bytes');
  let start=0,end=stat.size-1,code=200;
  if(req.headers.range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(!m||(!m[1]&&!m[2])){res.setHeader('Content-Range',`bytes */${stat.size}`);return fail(416,'Unsupported byte range.');}
    if(!m[1]){const n=Number(m[2]);start=Math.max(0,stat.size-n);}else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=stat.size){res.setHeader('Content-Range',`bytes */${stat.size}`);return fail(416,'Invalid range.');}
    code=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${stat.size}`);
  }
  res.setHeader('Content-Length',Math.max(0,end-start+1));res.writeHead(code);
  if(req.method==='HEAD'||!stat.size)return res.end();
  const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Port occupied. Use PORT=4176 npm start.':err.message);process.exitCode=1;});
server.listen(port,host,()=>console.log(`SDO original Story 1: http://${remote?'localhost':host}:${server.address().port}\nStorage: browser only. Server has no data-writing API.`));
