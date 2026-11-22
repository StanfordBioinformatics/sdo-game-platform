import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{spawnSync}from'node:child_process';import{files}from'./integrity.mjs';
const root=fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}
for(const p of files(root).filter(p=>/\.(?:mjs|js)$/.test(p)))run(['--check',p]);console.log('PASS: JavaScript syntax.');
run(['--test',...files(root).filter(p=>p.startsWith('test/')&&p.endsWith('.test.mjs'))]);run(['scripts/audit.mjs']);
const m=JSON.parse(fs.readFileSync(path.join(root,'publication.json')));if(!Object.values(m.approvals).every(x=>x===true))console.log('PRIVATE REVIEW CANDIDATE: publication/license approvals remain pending.');
