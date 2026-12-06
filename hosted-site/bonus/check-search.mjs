import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeSemanticIndex} from '../assets/semantic-search.js';

globalThis.location={search:''};
const {localizeResponse}=await import('../assets/i18n.js');
const load=(path)=>readFile(new URL(path,import.meta.url));
const {catalog}=JSON.parse(await load('../catalog.json'));
const sites=localizeResponse('catalog',catalog).sites.filter(s=>!s.archived);
const model=await load('../assets/semantic-model.bin');
const search=await makeSemanticIndex(sites,model.buffer.slice(model.byteOffset,model.byteOffset+model.length));
for (const [query,expected] of [
  ['بدي أتفرّج على شغل الزجاج اليدوي','سوق القزازين'],
  ['I enjoy woodworking and carving','بيت ساحور القديمة'],
  ['Roman antiquities','سبسطية'],
  ['أين أتعرف على نحت الخشب؟','بيت ساحور القديمة']
]) {
  assert(!sites.some(s=>(s.aliases||[]).includes(query)));
  const actual=sites.find(s=>s._id===search(query)[0])?.name_ar;
  assert.equal(actual,expected,query);
  console.log(query,'→',actual);
}
assert.deepEqual(search('!!!'),[]);

