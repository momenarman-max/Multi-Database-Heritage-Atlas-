const encoder = new TextEncoder();
const bytes = a => Uint8Array.from(atob(a), c => c.charCodeAt(0));
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
const hash = s => crypto.subtle.digest('SHA-256', encoder.encode(s)).then(b64);
async function verifier(password,salt){
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:bytes(salt)},key,256));
}
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...headers}});
const fail=(message='تحقّق من بيانات الطلب.',status=400)=>json({error:message},status);
const cookies=t=>({'Set-Cookie':'__Host-atlas='+t+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(t?604800:0)});
async function handle(req,env){
  const url=new URL(req.url),path=url.pathname,post=req.method==='POST';
  if(path==='/health' && !post)return json({application:'heritage-atlas-platform',storage:'sites-d1'});
  if(!post && req.method!=='GET' && req.method!=='HEAD')return fail('',405);
  if(!path.startsWith('/api/')){
    const file=path==='/'?'/index.html':path;
    if(post || !Object.hasOwn(assets,file))return fail('',404);
    const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',ttf:'font/ttf',woff2:'font/woff2',jpg:'image/jpeg',bin:'application/octet-stream',txt:'text/plain; charset=utf-8'};
    return new Response(req.method==='HEAD'?null:bytes(assets[file]),{headers:{'Content-Type':mime[file.split('.').pop()],'X-Content-Type-Options':'nosniff'}});
  }
  if(post){
    const origin = req.headers.get('Origin');
    // The Vercel rewrite forwards the browser's original Origin to the Sites Worker.
    const vercelForm = url.origin === 'https://palestine-heritage-atlas-main.wael2yasser3.chatgpt.site'
      && origin === 'https://multi-database-heritage-atlas.vercel.app'
      && req.headers.get('Sec-Fetch-Site') === 'same-origin';
    const type = req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if ((origin !== url.origin && !vercelForm) || type !== 'application/json') return fail('',403);
  }
  let data={};
  if(post){const raw=await req.text();if(raw.length>8192)return fail();try{data=JSON.parse(raw);}catch{return fail();}if(!data||typeof data!=='object')return fail();}
  const db=env.DB;
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const all=async(sql,...args)=>(await stmt(sql,...args).all()).results;
  if(!post && path==='/api/catalog')return json({...catalog,near});
  const token=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-atlas=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const tokenHash=token?await hash(token):'';
  const user=token?await stmt('SELECT u.id,u.name,u.interests,u.languages FROM users u JOIN sessions s ON s.user_id=u.id WHERE token=? AND expires>?',tokenHash,Date.now()).first():null;
  const profile=row=>({id:row.id,name:row.name,interests:JSON.parse(row.interests),languages:JSON.parse(row.languages)});
  if(!post && path==='/api/me')return json(user && profile(user));
  if(!post && path==='/api/analytics'){
    const [most_visited,peak_quarters,guide_ratings,site_ratings,busiest_weekdays,monthly,satisfaction]=await Promise.all([
      all("SELECT site_id,count(*) visits FROM bookings WHERE status='completed' GROUP BY site_id ORDER BY visits DESC"),
      all("SELECT CAST((CAST(strftime('%m',coalesce(completed_at,departure_at,service_at)) AS INTEGER)-1)/3 AS INTEGER)+1 quarter,count(*) visits FROM bookings WHERE status='completed' GROUP BY quarter ORDER BY visits DESC"),
      all('SELECT guide_id,avg(rating) rating FROM bookings WHERE rating IS NOT NULL AND guide_id IS NOT NULL GROUP BY guide_id ORDER BY rating DESC'),
      all('SELECT site_id,avg(rating) rating FROM bookings WHERE rating IS NOT NULL GROUP BY site_id ORDER BY rating DESC'),
      all(`SELECT (CAST(strftime('%w', coalesce(completed_at,departure_at,service_at)) AS INTEGER)+6)%7+1 AS weekday,
                  count(*) AS visits FROM bookings WHERE status='completed'
           GROUP BY weekday ORDER BY visits DESC,weekday`),
      all(`SELECT site_id, strftime('%Y-%m', coalesce(completed_at,departure_at,service_at)) AS month,
                  count(*) AS visits, round(avg(rating),2) AS mean_rating,
                  round(avg(julianday(coalesce(completed_at,departure_at,service_at))-julianday(created_at)),2) AS lead_days
           FROM bookings WHERE status='completed' GROUP BY site_id,month ORDER BY visits DESC,month,site_id`),
      stmt('SELECT count(rating) total,avg(rating) mean,sum(rating>=4) positive FROM bookings').first()]);
    return json({most_visited,peak_quarters,guide_ratings,site_ratings,busiest_weekdays,monthly,satisfaction});
  }
  if(!post && path.startsWith('/api/sites/')){
    const id=path.split('/').pop(),site=catalog.sites.find(s=>s._id===id);
    if(!site)return fail('',404);
    const tours=catalog.tours.filter(t=>t.site_ids.includes(id)),guesthouses=catalog.guesthouses.filter(g=>g.site_id===id);
    const nearby=catalog.sites.filter(s=>!s.archived && s._id!==id && near.some(pair=>pair.includes(id)&&pair.includes(s._id))).map(s=>({id:s._id,name:s.name_ar}));
    const candidates=new Set([id,...nearby.map(place=>place.id)]);
    const guides=catalog.guides.map(g=>({
      id:g._id,name:g.name_ar,
      covered:[...new Set(covers[g._id] || [])].filter(siteId=>candidates.has(siteId)).length
    })).filter(g=>g.covered>0).sort((a,b)=>b.covered-a.covered || a.id.localeCompare(b.id));
    const stats=await stmt("SELECT count(*) visits,avg(rating) mean_rating FROM bookings WHERE site_id=? AND status='completed'",id).first();
    const reviews=await all('SELECT rating,body FROM bookings WHERE site_id=? AND rating IS NOT NULL ORDER BY rating DESC,coalesce(reviewed_at,created_at) DESC,id LIMIT 5',id);
    return json({MongoDB:{site,tours,guesthouses},Neo4j:{nearby,guides},PostgreSQL:{stats,reviews}});
  }
  if(post && ['/api/register','/api/login'].includes(path)){
    const email=String(data.email||'').toLowerCase().trim(),pw=data.password;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||typeof pw!=='string'||pw.length<8||pw.length>128)return fail();
    let account;
    if(path.endsWith('register')){
      const name=String(data.name||'').trim();
      const tags=data.interests ?? [], language=data.language ?? 'ar';
      if(!name||name.length>80||!Array.isArray(tags)||!tags.every(t=>['عمارة','حرف','آثار'].includes(t))||!['ar','en','fr','es','de'].includes(language))return fail();
      const interests=JSON.stringify([...new Set(tags)]),languages=JSON.stringify([language]);
      const salt=b64(crypto.getRandomValues(new Uint8Array(16))),id=crypto.randomUUID();
      const saved=await stmt('INSERT INTO users(id,email,name,salt,verifier,interests,languages) VALUES(?,?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING',id,email,name,salt,await verifier(pw,salt),interests,languages).run();
      if(!saved.meta.changes)return fail('تعذّر إنشاء الحساب بهذا البريد.',409);
      account={id,name,interests,languages};
    }else{
      account=await stmt('SELECT * FROM users WHERE email=?',email).first();
      const digest=account?.verifier.startsWith('scrypt:')
        ? 'scrypt:'+b64(legacyScrypt.syncScrypt(encoder.encode(pw),bytes(account.salt),16384,8,1,32))
        : await verifier(pw,account?.salt||'AAAAAAAAAAAAAAAAAAAAAA==');
      if(!account||digest!==account.verifier)return fail('تحقق من البريد وكلمة المرور.',401);
    }
    const session=crypto.randomUUID();
    await stmt('INSERT INTO sessions VALUES(?,?,?)',await hash(session),account.id,Date.now()+604800000).run();
    return json(profile(account),200,cookies(session));
  }
  if(!user)return fail('سجّل الدخول أولًا.',401);
  if(post && path==='/api/logout'){await stmt('DELETE FROM sessions WHERE token=?',tokenHash).run();return json({},200,cookies(''));}
  if(!post && path==='/api/recommendations'){
    const rows=await all(`SELECT b.site_id AS id,count(DISTINCT peer.id) AS peers
      FROM users peer JOIN bookings b ON b.user_id=peer.id AND b.status='completed'
      WHERE peer.id<>? AND EXISTS (
        SELECT 1 FROM json_each(peer.interests) tag JOIN json_each(?) mine ON mine.value=tag.value
      ) AND NOT EXISTS (
        SELECT 1 FROM bookings seen WHERE seen.user_id=? AND seen.site_id=b.site_id AND seen.status='completed'
      ) GROUP BY b.site_id ORDER BY peers DESC,b.site_id`,user.id,user.interests,user.id);
    const places=new Map(catalog.sites.filter(s=>!s.archived).map(s=>[s._id,s.name_ar]));
    return json(rows.filter(r=>places.has(r.id)).map(r=>({...r,name:places.get(r.id)})));
  }
  if(!post && path==='/api/bookings')return json(await all('SELECT * FROM bookings WHERE user_id=? ORDER BY created_at DESC',user.id));
  if(post && path==='/api/bookings'){
    const {kind,offering,at,departure}=data;
    const o=['tours','guesthouses'].includes(kind)&&catalog[kind].find(v=>v._id===offering);
    const now=new Date().toISOString();
    if(!o||(at && !(Date.parse(at)>Date.now()))||(departure && !(kind==='guesthouses' && Date.parse(departure)>Date.parse(at)))||(kind==='guesthouses' && !!at!==!!departure))return fail();
    const id=crypto.randomUUID();
    await stmt("INSERT INTO bookings(id,user_id,offering_type,offering_id,site_id,guide_id,service_at,departure_at,status,created_at) VALUES(?,?,?,?,?,?,?,?,'requested',?)",id,user.id,kind,o._id,o.site_id||o.site_ids[0],o.guide_id||null,at?new Date(at).toISOString():now,departure?new Date(departure).toISOString():null,now).run();
    return json({id},201);
  }
  const match=path.match(/^\/api\/bookings\/([a-f0-9-]+)\/(confirm|complete|cancel|review)$/);
  if(post && match){
    const [,id,action]=match;
    let op;
    if(action==='review'){
      const body=String(data.body||'').trim();
      if(!Number.isInteger(data.rating)||data.rating<1||data.rating>5||!body||body.length>600)return fail();
      op=stmt("UPDATE bookings SET rating=?,body=?,reviewed_at=? WHERE id=? AND user_id=? AND status='completed' AND rating IS NULL",data.rating,body,new Date().toISOString(),id,user.id);
    }else if(action==='complete'){
      op=stmt(`UPDATE bookings SET status='completed',completed_at=?
               WHERE id=? AND user_id=? AND status='confirmed'
               AND julianday(coalesce(departure_at,service_at))<=julianday('now')`,new Date().toISOString(),id,user.id);
    }else{
      const transitions={confirm:"status='requested'",cancel:"status IN ('requested','confirmed')"};
      op=stmt('UPDATE bookings SET status=? WHERE id=? AND user_id=? AND '+transitions[action],{confirm:'confirmed',cancel:'cancelled'}[action],id,user.id);
    }
    return (await op.run()).meta.changes?json({}):fail('تعذّر تحديث الحجز في حالته الحالية.',409);
  }
  return fail('',404);
}
export default {async fetch(req,env){try{return await handle(req,env);}catch(error){console.error(error.message);return fail('تعذّر الاتصال بالخدمة.',503);}}};
