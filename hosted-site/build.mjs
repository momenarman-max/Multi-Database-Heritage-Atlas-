import fs from 'node:fs';
const assets={};
for(const f of fs.readdirSync('assets')) assets['/'+f]=fs.readFileSync('assets/'+f).toString('base64');
fs.mkdirSync('dist/server',{recursive:true});
const code='const assets='+JSON.stringify(assets)+';\nconst {catalog,near,covers}='+fs.readFileSync('catalog.json','utf8')+';\n'+fs.readFileSync('handler.mjs','utf8');
fs.writeFileSync('dist/server/index.js',code);
