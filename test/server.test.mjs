import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import os from'node:os';import http from'node:http';import{spawn}from'node:child_process';import{fileURLToPath}from'node:url';
const original=fileURLToPath(new URL('../server.mjs',import.meta.url));
test('read-only static server boundaries and media ranges',async t=>{
 const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'sdo-native-http-')));let child;
 try{fs.mkdirSync(path.join(dir,'public'));fs.copyFileSync(original,path.join(dir,'server.mjs'));fs.writeFileSync(path.join(dir,'public/index.html'),'<h1>test</h1>');fs.writeFileSync(path.join(dir,'private.txt'),'not-served');fs.writeFileSync(path.join(dir,'public/audio.mp3'),Buffer.from([255,251,0,1,2,3,4,5]));fs.symlinkSync(path.join(dir,'private.txt'),path.join(dir,'public/link.html'));fs.writeFileSync(path.join(dir,'distribution.json'),JSON.stringify({files:['public/index.html','public/audio.mp3','public/link.html']}));
 child=spawn(process.execPath,['server.mjs'],{cwd:dir,env:{...process.env,PORT:'0',SDO_HOST:'127.0.0.1',SDO_ALLOW_REMOTE:'0'},stdio:['ignore','pipe','pipe']});
 const port=await new Promise((resolve,reject)=>{let s='';const timer=setTimeout(()=>reject(new Error('Server timeout')),6000);child.once('exit',c=>{clearTimeout(timer);reject(new Error('Server exited '+c));});child.stdout.on('data',b=>{s+=b;const m=/127\.0\.0\.1:(\d+)/.exec(s);if(m){clearTimeout(timer);resolve(Number(m[1]));}});});
 const request=(url,headers={},method='GET')=>new Promise((resolve,reject)=>{const q=http.request({host:'127.0.0.1',port,path:url,method,headers},r=>{const b=[];r.on('data',x=>b.push(x));r.on('end',()=>resolve({code:r.statusCode,headers:r.headers,body:Buffer.concat(b)}));});q.on('error',reject);q.end();});
 await t.test('home is served, no API and no session cookies',async()=>{const r=await request('/');assert.equal(r.code,200);assert.equal(r.headers['set-cookie'],undefined);assert.match(r.headers['content-security-policy'],/connect-src 'none'/);assert.match(r.headers['content-security-policy'],/media-src 'self'/);});
 await t.test('private file and API requests blocked',async()=>{for(const p of['/private.txt','/.env','/.git/config','/api/login','/api/progress/event','/server.mjs','/reports/report.txt'])assert.equal((await request(p)).code,404,p);});
 await t.test('declared symlink still blocked',async()=>assert.equal((await request('/link.html')).code,404));
 await t.test('wrong Host and cross-site resource requests blocked',async()=>{assert.equal((await request('/',{host:'untrusted.invalid'})).code,403);assert.equal((await request('/',{'sec-fetch-site':'cross-site'})).code,403);});
 await t.test('write methods are refused',async()=>assert.equal((await request('/',{},'POST')).code,405));
 await t.test('encoded traversal blocked',async()=>assert.equal((await request('/%2e%2e/private.txt')).code,400));
 await t.test('audio byte range works',async()=>{const r=await request('/audio.mp3',{range:'bytes=2-5'});assert.equal(r.code,206);assert.equal(r.body.length,4);assert.equal(r.headers['content-range'],'bytes 2-5/8');});
 await t.test('bad audio ranges rejected',async()=>assert.equal((await request('/audio.mp3',{range:'bytes=100-200'})).code,416));
 }finally{if(child){child.kill();await new Promise(r=>{if(child.exitCode!==null)r();else child.once('exit',r);});}fs.rmSync(dir,{recursive:true,force:true});}
});
