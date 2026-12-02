import {create, insert, search} from './orama.js';

function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}|ـ/gu,'')
    .replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}

// Character pairs, triples and whole words preserve partial spelling matches.
// Each alias has its own vector so a short query is not diluted by a long description.
function embedding(text) {
  const vector = Array(512).fill(0);
  function add(term,weight) {
    let hash = 2166136261;
    for (const char of term) hash = Math.imul(hash ^ char.codePointAt(0),16777619);
    vector[hash >>> 0 & 511] += weight;
  }
  for (const word of text.split(' ').filter(Boolean)) {
    add('word:'+word,2);
    const marked='^'+word+'$';
    for(const n of [2,3]) for(let i=0;i<=marked.length-n;i++) add(marked.slice(i,i+n),1);
  }
  return vector;
}

export async function createSiteSearch(catalog) {
  const sites=catalog.sites.filter(site=>!site.archived);
  const db=await create({schema:{siteId:'string',phrase:'string',embedding:'vector[512]'}});
  for(const site of sites){
    const city=catalog.cities.find(c=>c.id===site.city_id)?.name || '';
    const phrases=[site.name_ar,...site.aliases||[],site.description_ar,city,...site.tags];
    for(const phrase of new Set(phrases.map(normalize).filter(Boolean))){
      await insert(db,{siteId:site._id,phrase,embedding:embedding(phrase)});
    }
  }
  return input=>{
    const query=normalize(input);
    if(!query)return sites;
    const scores=new Map();
    const hits=search(db,{mode:'vector',vector:{property:'embedding',value:embedding(query)},similarity:.37,limit:sites.length*12}).hits;
    for(const {document:doc,score} of hits){
      scores.set(doc.siteId,Math.max(scores.get(doc.siteId)||0,doc.phrase===query?2:score));
    }
    for(const site of sites){
      if(normalize(site.name_ar+' '+site.description_ar).includes(query)){
        scores.set(site._id,Math.max(scores.get(site._id)||0,.75));
      }
    }
    const threshold=Math.max(...scores.values())===2?2:0;
    return sites.filter(s=>scores.has(s._id) && scores.get(s._id)>=threshold).sort((a,b)=>scores.get(b._id)-scores.get(a._id));
  };
}
