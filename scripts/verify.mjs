import path from 'node:path';import fs from 'node:fs';import {fileURLToPath}from'node:url';import{verify}from'./integrity.mjs';
const root=fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
console.log(`PASS: ${verify(root)} file checksums match. Integrity check, not an authenticity signature.`);
