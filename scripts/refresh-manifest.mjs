import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{writeManifest}from'./integrity.mjs';
const root=fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
if(!process.argv.includes('--reviewed'))throw new Error('Review every changed/new file first, then pass --reviewed. This records integrity, not permission to publish.');
const m=writeManifest(root);console.log(`Updated checksums for ${Object.keys(m.sha256).length} reviewed files. Run npm run check next.`);
