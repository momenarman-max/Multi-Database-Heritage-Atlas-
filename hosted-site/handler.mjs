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
  if(!post && req.method!=='GET' && req.method!=='HEAD')return fail('',405);
  if(!path.startsWith('/api/')){
    const file=path==='/'?'/index.html':path;
    if(post || !Object.hasOwn(assets,file))return fail('',404);
    const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',ttf:'font/ttf',woff2:'font/woff2',jpg:'image/jpeg',bin:'application/octet-stream',txt:'text/plain; charset=utf-8'};
    return new Response(req.method==='HEAD'?null:bytes(assets[file]),{headers:{'Content-Type':mime[file.split('.').pop()],'X-Content-Type-Options':'nosniff'}});
  }
  if(post && (req.headers.get('Origin')!==url.origin || !req.headers.get('Content-Type')?.startsWith('application/json')))return fail('',403);
  let data={};
  if(post){const raw=await req.text();if(raw.length>8192)return fail();try{data=JSON.parse(raw);}catch{return fail();}if(!data||typeof data!=='object')return fail();}
  const db=env.DB;
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const all=async(sql,...args)=>(await stmt(sql,...args).all()).results;
  if(!post && path==='/api/catalog')return json({...catalog,near});
  const token=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-atlas=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const tokenHash=token?await hash(token):'';
  const user=token?await stmt('SELECT u.id,u.name FROM users u JOIN sessions s ON s.user_id=u.id WHERE token=? AND expires>?',tokenHash,Date.now()).first():null;
  if(!post && path==='/api/me')return json(user);
  if(!post && path==='/api/analytics'){
    const [most_visited,peak_quarters,guide_ratings,site_ratings,satisfaction]=await Promise.all([
      all("SELECT site_id,count(*) visits FROM bookings WHERE status='completed' GROUP BY site_id ORDER BY visits DESC"),
      all("SELECT CAST((CAST(strftime('%m',service_at) AS INTEGER)-1)/3 AS INTEGER)+1 quarter,count(*) visits FROM bookings WHERE status='completed' GROUP BY quarter ORDER BY visits DESC"),
      all('SELECT guide_id,avg(rating) rating FROM bookings WHERE rating IS NOT NULL AND guide_id IS NOT NULL GROUP BY guide_id ORDER BY rating DESC'),
      all('SELECT site_id,avg(rating) rating FROM bookings WHERE rating IS NOT NULL GROUP BY site_id ORDER BY rating DESC'),
      stmt('SELECT count(rating) total,avg(rating) mean,sum(rating>=4) positive FROM bookings').first()]);
    return json({most_visited,peak_quarters,guide_ratings,site_ratings,satisfaction});
  }
  if(!post && path.startsWith('/api/sites/')){
    const id=path.split('/').pop(),site=catalog.sites.find(s=>s._id===id);
    if(!site)return fail('',404);
    const tours=catalog.tours.filter(t=>t.site_ids.includes(id)),guesthouses=catalog.guesthouses.filter(g=>g.site_id===id);
    const nearby=catalog.sites.filter(s=>!s.archived && s._id!==id && near.some(pair=>pair.includes(id)&&pair.includes(s._id))).map(s=>({id:s._id,name:s.name_ar}));
    const guides=catalog.guides.filter(g=>covers[g._id].includes(id)).map(g=>({name:g.name_ar}));
    const stats=await stmt("SELECT count(*) visits,avg(rating) mean_rating FROM bookings WHERE site_id=? AND status='completed'",id).first();
    const reviews=await all('SELECT rating,body FROM bookings WHERE site_id=? AND rating IS NOT NULL ORDER BY created_at DESC',id);
    return json({MongoDB:{site,tours,guesthouses},Neo4j:{nearby,guides},PostgreSQL:{stats,reviews}});
  }
  if(post && ['/api/register','/api/login'].includes(path)){
    const email=String(data.email||'').toLowerCase().trim(),pw=data.password;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||typeof pw!=='string'||pw.length<8||pw.length>128)return fail();
    let account;
    if(path.endsWith('register')){
      const name=String(data.name||'').trim();
      if(!name||name.length>80)return fail();
      const salt=b64(crypto.getRandomValues(new Uint8Array(16))),id=crypto.randomUUID();
      const saved=await stmt('INSERT INTO users VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING',id,email,name,salt,await verifier(pw,salt)).run();
      if(!saved.meta.changes)return fail('تعذّر إنشاء الحساب بهذا البريد.',409);
      account={id,name};
    }else{
      account=await stmt('SELECT * FROM users WHERE email=?',email).first();
      const digest=await verifier(pw,account?.salt||'AAAAAAAAAAAAAAAAAAAAAA==');
      if(!account||digest!==account.verifier)return fail('تحقق من البريد وكلمة المرور.',401);
    }
    const session=crypto.randomUUID();
    await stmt('INSERT INTO sessions VALUES(?,?,?)',await hash(session),account.id,Date.now()+604800000).run();
    return json({id:account.id,name:account.name},200,cookies(session));
  }
  if(!user)return fail('سجّل الدخول أولًا.',401);
  if(post && path==='/api/logout'){await stmt('DELETE FROM sessions WHERE token=?',tokenHash).run();return json({},200,cookies(''));}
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
      op=stmt("UPDATE bookings SET rating=?,body=? WHERE id=? AND user_id=? AND status='completed' AND rating IS NULL",data.rating,body,id,user.id);
    }else{
      const transitions={confirm:"status='requested'",cancel:"status IN ('requested','confirmed')",complete:"status='confirmed' AND julianday(coalesce(departure_at,service_at))<=julianday('now')"};
      op=stmt('UPDATE bookings SET status=? WHERE id=? AND user_id=? AND '+transitions[action],{confirm:'confirmed',complete:'completed',cancel:'cancelled'}[action],id,user.id);
    }
    return (await op.run()).meta.changes?json({}):fail('تعذّر تحديث الحجز في حالته الحالية.',409);
  }
  return fail('',404);
}
export default {async fetch(req,env){try{return await handle(req,env);}catch(error){console.error(error.message);return fail('تعذّر الاتصال بالخدمة.',503);}}};
