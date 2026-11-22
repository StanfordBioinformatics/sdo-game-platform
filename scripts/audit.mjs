import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{execFileSync}from'node:child_process';import{files}from'./integrity.mjs';
const root=fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..')),list=files(root);
try{const top=fs.realpathSync(execFileSync('git',['rev-parse','--show-toplevel'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim());if(top!==root)throw new Error('PARENT_GIT_REPOSITORY');}catch(e){if(e.message==='PARENT_GIT_REPOSITORY')throw new Error('Place the demo outside its parent Git repository.');}
const approvedRoots=['public/','scripts/','test/','docs/','.github/'];
const topNames=new Set(['package.json','package-lock.json','server.mjs','README.md','LICENSE-NOTICE.md','LICENSE','MEDIA-LICENSE.md','MEDIA-CREDITS.md','SECURITY.md','CONTRIBUTING.md','CITATION.cff','publication.json','provenance.json','media-manifest.json','distribution.json','SHA256SUMS','Dockerfile','.dockerignore','.gcloudignore','.gitignore','.nvmrc','requirements-browser.txt']);
const deny=/(?:^|\/)(?:\.env(?:\..*)?|.*\.pem|.*\.key|credentials[^/]*|service[-_]?account[^/]*|story1-local-results(?:[^/]*)\.json)$/i;
for(const p of list){if(deny.test(p)||(!approvedRoots.some(r=>p.startsWith(r))&&!topNames.has(p)))throw new Error('Unexpected release file: '+p);if(/\.(js|mjs|json|html|css|md|cff|yml)$/.test(p)){
 const s=fs.readFileSync(path.join(root,p),'utf8');if(/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bAIza[\w-]{30,}|\bgh[pousr]_[\w]{25,}/.test(s))throw new Error('Credential-like text: '+p);
 if(p.startsWith('public/')&&/\bfetch\s*\(|XMLHttpRequest|sendBeacon\s*\(|new\s+WebSocket/.test(s))throw new Error('Network API in runtime: '+p);
 if(p.startsWith('public/')&&/stanfordmedicine\.qualtrics\.com|docs\.google\.com\/forms|\/api\/(?:login|progress|surveys|ops)/.test(s))throw new Error('Production integration in runtime: '+p);
}}
try { const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).split('\0').filter(Boolean); for(const p of tracked)if(!list.includes(p))throw new Error('TRACKED_PRIVATE:'+p); } catch(e) { if(e.message.startsWith('TRACKED_PRIVATE:'))throw new Error('Tracked file is outside the release inventory: '+e.message.slice(16)); }
for(const p of list)if(p.startsWith('public/')&&!/\.(?:js|css|html|png|jpg|jpeg|mp3)$/.test(p))throw new Error('Unapproved public file type: '+p);
const expected=JSON.parse(fs.readFileSync(path.join(root,'distribution.json'),'utf8')).files;if(JSON.stringify(list)!==JSON.stringify(expected))throw new Error('Unexpected/missing file relative to manifest.');
const media=JSON.parse(fs.readFileSync(path.join(root,'media-manifest.json'),'utf8'));for(const a of media.assets){if(!list.includes('public/'+a.path))throw new Error('Missing asset: '+a.path);}
console.log(`PASS: bounded release audit (${list.length} files, ${media.assets.length} media assets). This is not a complete security certification.`);
