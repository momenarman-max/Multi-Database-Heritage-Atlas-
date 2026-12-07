import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('dist/server', {recursive: true});
copyFileSync('demo-proxy.mjs', 'dist/server/index.js');
