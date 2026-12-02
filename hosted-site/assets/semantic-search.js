import {create,insert,search} from './orama.js';

const MODEL_URL = new URL('./semantic-model.bin', import.meta.url);

export function encoder(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x41544d31) throw new Error('Invalid embedding model');
  const width = view.getUint32(4,true), count = view.getUint32(8,true), length = view.getUint32(12,true);
  const words = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,16,length)));
  const ids = new Map(words.map((word,i)=>[word,i]));
  const offset = 16 + Math.ceil(length/4)*4;
  const scales = new Float32Array(buffer,offset,count);
  const rows = new Int8Array(buffer,offset+count*4,count*width);
  function tokenize(word) {
    const result=[];
    for (let start=0;start<word.length;) {
      let end=word.length, id;
      while (end>start) {
        id=ids.get((start?'##':'')+word.slice(start,end));
        if(id!==undefined) break;
        end--;
      }
      if(end===start) return [];
      result.push(id); start=end;
    }
    return result;
  }
  return text=>{
    const vector=new Array(width).fill(0);
    const tokens=text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[a-z0-9\u0621-\u064a]+/g)||[];
    for (const word of tokens) for (const id of tokenize(word)) {
      for(let i=0;i<width;i++) vector[i]+=scales[id]*rows[id*width+i];
    }
    const norm=Math.hypot(...vector);
    return norm ? vector.map(x=>x/norm) : null;
  };
}

export async function makeSemanticIndex(sites,buffer) {
  const encode=encoder(buffer);
  const db=await create({schema:{siteId:'string',embedding:'vector[96]'}});
  for(const site of sites) {
    for(const passage of new Set(site.semanticDescriptions || [site.description_ar])) {
      const embedding=encode(passage);
      if(embedding) await insert(db,{siteId:site._id,embedding});
    }
  }
  return query=>{
    const vector=encode(query);
    if(!vector) return [];
    const result=search(db,{mode:'vector',vector:{property:'embedding',value:vector},similarity:0.25,limit:sites.length*2});
    const unique=new Map();
    for(const hit of result.hits) if(!unique.has(hit.document.siteId)) unique.set(hit.document.siteId,hit.score);
    return [...unique.keys()];
  };
}

export async function loadSemanticIndex(sites) {
  const response=await fetch(MODEL_URL);
  if(!response.ok) throw new Error('Embedding model is unavailable');
  return makeSemanticIndex(sites,await response.arrayBuffer());
}

