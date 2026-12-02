import {t, locale, language, initializeLanguage, localizeResponse, errorMessage} from './i18n.js';
initializeLanguage();
import {createSiteSearch} from './search.js';
import {loadSemanticIndex} from './semantic-search.js';
let findSites, semanticSearch, semanticLoading;
'use strict';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const arabic = value => Number(value).toLocaleString(locale,{maximumFractionDigits:2});
const date = value => new Date(value).toLocaleString(locale);
const states = {requested:t("قيد الطلب"), confirmed:t("مؤكد"), completed:t("مكتمل"), cancelled:t("ملغى")};
let catalog, me, pending, revision=0;
const view=$('#view'), dialog=$('dialog');
const item=(kind,id)=>catalog[kind].find(row=>row._id===id || row.id===id);
const city=id=>item('cities',id)?.name || '';
const linkSite=id=>'#/site/'+encodeURIComponent(id);
async function api(path,data){
 const options=data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)};
 const response=await fetch('/api/'+path,options), result=await response.json();
 if(!response.ok) throw Error(errorMessage(result.error) || `${t("تعذر تنفيذ الطلب. حاول مرة أخرى")}.`);
 return localizeResponse(path, result);
}
function modal(title,html){$('#dialogTitle').textContent=title;$('#panel').innerHTML=html;$('.error').textContent='';if(!dialog.open)dialog.showModal();}
function account(){ $('#account').textContent=me?me.name+` · ${t("حسابي")}`:t("دخول الزوار");}
function auth(create=false){
 modal(create?t("إنشاء حساب زائر"):t("تسجيل الدخول"),'<form id="auth">'+(create?`<label>${t("الاسم")}<input name="name" maxlength="80" required autocomplete="name"></label>`:'')+`<label>${t("البريد الإلكتروني")}<input type="email" name="email" required autocomplete="email" dir="ltr"></label><label>${t("كلمة المرور")}<input type="password" name="password" minlength="8" maxlength="128" required autocomplete="`+(create?'new':'current')+'-password" dir="ltr"></label>'+(create?`<fieldset><legend>${t("اهتماماتك")}</legend>`+[t("آثار"),t("حرف"),t("عمارة")].map(x=>'<label><input type="checkbox" name="interest" value="'+x+'"> '+x+'</label>').join('')+'</fieldset>':'')+'<button class="primary" value="'+(create?'register':'login')+'">'+(create?t("إنشاء الحساب"):t("دخول"))+'</button> <button type="button" class="secondary" data-act="'+(create?'login':'register')+'">'+(create?t("لدي حساب"):t("إنشاء حساب جديد"))+'</button></form>');
}
const destinationPhotos={
 [t("البلدة القديمة في الخليل")]:['hebron-historic-view.jpg',t("البلدة القديمة في الخليل والحرم الإبراهيمي · صورة تاريخية من مكتبة الكونغرس")],
 [t("سوق القزازين")]:['hebron-glass.jpg',t("من حرفة المدينة: الزجاج الخليلي")],
 [t("حارة العقابة")]:['aqaba.jpg',t("حارة العقابة التاريخية · الخليل")],
 [t("كنيسة المهد")]:['bethlehem.jpg',t("كنيسة المهد · بيت لحم")],
 [t("شارع النجمة")]:['star.jpg',t("شارع النجمة · بيت لحم")],
 [t("بيت ساحور القديمة")]:['sahour.jpg',t("داخل بيت في بيت ساحور · صورة تاريخية")],
 [t("البلدة القديمة في نابلس")]:['nablus-old-city-street.jpg',`${t("زقاق في البلدة القديمة بنابلس · تصوير")} Fida.kh`],
 [t("سبسطية")]:['sebastia-columns.jpg',t("الأعمدة الحجرية في سبسطية")],
 [t("المسجد الصلاحي الكبير")]:['Nablus_Great_Mosque.jpg',t("مئذنة المسجد الصلاحي الكبير · صورة تاريخية")],
 [t("بئر يعقوب")]:['jacobs-well.jpg',t("بئر يعقوب نحو ١٨٩٠–١٩٠٠ · مكتبة الكونغرس")],
 [t("تل الرميدة")]:['rumeida.jpg',t("بقايا البركة الغربية في تل الرميدة · الخليل")]
};
function placePhoto(site){
 const photo=destinationPhotos[site.name_ar];
 if(!photo)return '';
 return '<figure class="place-photo"><img src="/'+photo[0]+'" alt="'+photo[1]+'"><figcaption>'+photo[1]+'</figcaption></figure>';
}
function sebastiaAlbum(){
 const images=[destinationPhotos[t("سبسطية")],['sebastia-square.jpg',t("الساحة ومركز الاستعلامات")],['sebastia-courtyard.jpg',t("القبة والمئذنة في محيط مسجد النبي يحيى")]];
 return '<div class="sebastia-album">'+images.map(([src,caption])=>'<figure class="place-photo"><a href="/'+src+'"><img src="/'+src+'" alt="'+caption+'"></a><figcaption>'+caption+'</figcaption></figure>').join('')+'</div>';
}
function mountGallery(){
 const figure=view.querySelector('.hero figure');
 const photos=[destinationPhotos[t("كنيسة المهد")],destinationPhotos[t("حارة العقابة")],destinationPhotos[t("البلدة القديمة في نابلس")],
  ...Object.values(destinationPhotos).filter(photo=>!['bethlehem.jpg','aqaba.jpg','nablus-old-city-street.jpg'].includes(photo[0])),
  ['hebron.jpg',t("الحرم الإبراهيمي · الخليل")],['sebastia-square.jpg',t("من ساحة سبسطية")],
  ['sebastia-courtyard.jpg',t("محيط مسجد النبي يحيى في سبسطية")],
  ['Palestine-2013-Aerial-Mar_Saba_Monastery.jpg',t("دير مار سابا · شرق بيت لحم")]];
 figure.className='heritage-gallery';
 figure.setAttribute('aria-live','off');
 figure.innerHTML=photos.map(([file,title],i)=>'<img src="/'+file+'" alt="'+title+'" class="'+(i===0?'current':'')+'" aria-hidden="'+(i!==0)+'">').join('')+
 `<figcaption></figcaption><button type="button" class="gallery-play">${t("إيقاف العرض")}</button>`;
 const slides=Array.from(figure.querySelectorAll('img')),caption=figure.querySelector('figcaption'),button=figure.querySelector('button');
 let current=0, timer;
 caption.textContent=photos[current][1];
 function advance(){
  if(!figure.isConnected){clearInterval(timer);return;}
  slides[current].classList.remove('current');slides[current].setAttribute('aria-hidden','true');
  current=(current+1)%slides.length;
  slides[current].classList.add('current');slides[current].setAttribute('aria-hidden','false');
  caption.textContent=photos[current][1];
 }
 function play(){timer=setInterval(advance,2000);button.textContent=t("إيقاف العرض");}
 button.onclick=()=>{
  if(timer){clearInterval(timer);timer=null;button.textContent=t("تشغيل العرض");}else play();
 };
 play();
}
function home(){
 view.innerHTML=`<section class="hero"><div class="heroCopy"><p class="location">${t("دليل السياحة التراثية في فلسطين · حجوزات تجريبية")}</p><h1>${t("اكتشف فلسطين")}<br>${t("على مهل")}</h1><p>${t("تجوّل بين أسواق الخليل وأزقة نابلس وحارات بيت لحم. اختر موقعًا وتعرّف إلى حكايته ومرشديه وبيوت الضيافة القريبة")}.</p><button class="gold" data-act="explore">${t("استكشف الوجهات")} ↓</button></div><figure></figure></section><section class="section"><h2>${t("دليل الوجهات")}</h2><div class="filters"><label>${t("ابحث عن موقع")}<input id="search" type="search" placeholder="${t("اسم الموقع أو وصفه")}"></label><label>${t("طريقة البحث")}<select id="search-mode"><option value="name">${t("بالاسم أو التهجئة")}</option><option value="meaning">${t("بمعنى الوصف")}</option></select></label><label>${t("المدينة")}<select id="city"><option value="">${t("كل المدن")}</option>`+catalog.cities.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+`</select></label><label>${t("التراث")}<select id="tag"><option value="">${t("كل الأنواع")}</option>`+[t("آثار"),t("حرف"),t("عمارة")].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><p id="count"></p><div id="discovery-walk"></div><div class="grid" id="cards"></div></section>';
 mountGallery();
 for(const id of ['search','city','tag','search-mode']) $('#'+id).oninput=cards;
 cards();
}
function discoveryWalk(start, ranked) {
 const panel=$('#discovery-walk');
 panel.replaceChildren();
 if(!start) return;
 const neighbors=new Set();
 for(const [a,b] of catalog.near || []){
   if(a===start._id) neighbors.add(b);
   if(b===start._id) neighbors.add(a);
 }
 const next=[...ranked,...catalog.sites].find(s=>neighbors.has(s._id) && !s.archived && s.city_id===start.city_id);
 if(!next) return;
 const stops=[start,next].map(s=>'<li><a class="under" href="'+linkSite(s._id)+'">'+esc(s.name_ar)+'</a></li>').join('');
 panel.innerHTML='<aside class="intro"><h3>'+t("مسار اكتشاف من محطتين")+'</h3><p>'+t("ابدأ بالوجهة الأقرب لوصفك، ثم استكشف مكانًا مرتبطًا بها في دليل المدينة.")+'</p><ol>'+stops+'</ol></aside>';
}
function cards(){
 discoveryWalk(null,[]);
 const meaning = $('#search-mode').value === 'meaning';
 const query = $('#search').value.trim();
 $('#search').placeholder = meaning ? t("صف التجربة التي تريدها") : t("اسم الموقع أو وصفه");
 if(meaning && query && !semanticSearch){
   $('#count').textContent=t("جارٍ تحميل نموذج البحث…"); $('#cards').replaceChildren();
   if(!semanticLoading){
     semanticLoading=loadSemanticIndex(catalog.sites.filter(s=>!s.archived)).then(index=>{
       semanticSearch=index;
       if($('#search-mode')) cards();
     }).catch(()=>{
       semanticLoading=null;
       if($('#search-mode')?.value!=='meaning') return;
       $('#count').textContent=t("تعذّر تحميل النموذج. أعد المحاولة أو ابحث بالاسم.");
       const retry=document.createElement('button'); retry.textContent=t("أعد المحاولة"); retry.onclick=cards;
       $('#cards').replaceChildren(retry);
     });
   }
   return;
 }
 const candidates=meaning && query ? semanticSearch(query).map(id=>item('sites',id)) : findSites(query);
 const filtered=candidates.filter(s=>(!$('#city').value || s.city_id===$('#city').value) && (!$('#tag').value || s.tags.includes($('#tag').value)));
 const rows=meaning && query ? filtered.slice(0,3) : filtered;
 $('#count').textContent=(language==='en' && rows.length===1 ? '1 matching destination' : arabic(rows.length)+` ${t("وجهات مطابقة")}`);
 if(meaning && query && rows.length) discoveryWalk(rows[0],candidates);
 if(meaning && query && rows.length) $('#count').textContent=t("وجهات قريبة من وصفك")+' · '+arabic(rows.length);
 $('#cards').innerHTML=rows.map(s=>'<a class="card" href="'+linkSite(s._id)+'">'+placePhoto(s)+'<small>'+esc(city(s.city_id))+' · '+esc(s.tags.join(`${t("،")} `))+'</small><h3>'+esc(s.name_ar)+'</h3><p>'+esc(s.description_ar)+`</p><b>${t("استكشف الموقع")} ${language==="en"?"→":"←"}</b></a>`).join('')||`${t("جرّب تغيير المدينة أو نوع التراث")}.`;
}
function offers(rows,kind){
 return rows.map(o=>{const tour=kind==='tours', g=tour?item('guides',o.guide_id):null;
 return '<article class="offer"><div><strong>'+esc(o.name_ar)+'</strong><p>'+esc(tour?`${t("المرشد")} `+g.name_ar+' · '+g.services.join(`${t("،")} `)+` · ${t("العربية والإنجليزية")}`:o.description_ar+' · '+[...o.rooms,...o.amenities].join(`${t("،")} `))+'</p>'+(tour?`<small>${t("جولة مشي في")} `+esc(o.site_ids.map(id=>item('sites',id).name_ar).join(`${t("،")} `))+' · '+arabic(o.price_ils)+` ${t("شيكل")}</small>`:'')+'</div><button class="action" data-act="book" data-kind="'+kind+'" data-id="'+esc(o._id)+'">'+(tour?t("احجز الجولة"):t("احجز الإقامة"))+'</button></article>';}).join('')||`<p>${t("لا تتوفر خيارات مسجّلة في هذا الموقع حاليًا")}.</p>`;
}
function itinerary(s){
 const stops={
 [t("البلدة القديمة في الخليل")]:[`${t("ابدأ عند مدخل السوق واقرأ شكل القوس الحجري")}.`,`${t("تتبّع مع المرشد كيف تتفرع الحارات عن طريق السوق")}.`,`${t("توقّف عند واجهة حانوت وناقش صلة الحرفة بالمكان")}.`],
 [t("سوق القزازين")]:[`${t("تعرّف إلى تسمية السوق مع المرشد")}.`,`${t("قارن واجهات المحال ومداخلها")}.`,`${t("اسأل عن الحرف التي يتذكّرها أهل السوق")}.`],
 [t("حارة العقابة")]:[`${t("تأمّل شكل الزقاق من مدخله")}.`,`${t("قارن الأقواس والأبواب على امتداد الحارة")}.`,`${t("ارسم مخططًا بسيطًا للعلاقة بين الطريق والفناء")}.`],
 [t("كنيسة المهد")]:[`${t("ابدأ من الساحة وتأمّل واجهة الكنيسة")}.`,`${t("تعرّف إلى باب التواضع عند المدخل")}.`,`${t("تتبّع صفوف الأعمدة في الصحن")}.`],
 [t("شارع النجمة")]:[`${t("ابدأ من واجهة حجرية تطل على الطريق")}.`,`${t("تتبّع تفاصيل الأبواب والنوافذ")}.`,`${t("قارن بين استعمال الطابق الأرضي والعلوي")}.`],
 [t("بيت ساحور القديمة")]:[`${t("انطلق من أحد أزقة البلدة")}.`,`${t("تعرّف إلى خشب الزيتون واستخداماته في الحرفة المحلية")}.`,`${t("استمع إلى حكاية عن انتقال الحرفة بين الأجيال")}.`],
 [t("البلدة القديمة في نابلس")]:[`${t("تتبّع مسارًا يربط السوق بالخانات")}.`,`${t("لاحظ كيف يتغير إيقاع الشارع بين المحال والأفنية")}.`,`${t("ناقش دور الحرفيين في حياة السوق")}.`],
 [t("سبسطية")]:[`${t("ابدأ من ساحة البلدة")}.`,`${t("تأمّل المئذنة وبقايا الكنيسة المحيطة بمسجد النبي يحيى")}.`,`${t("انتقل إلى الموقع الأثري لتتبّع صفوف الأعمدة")}.`],
 [t("المسجد الصلاحي الكبير")]:[`${t("ابدأ بمدخل المسجد الشرقي")}.`,`${t("تأمّل المئذنة وبركة الوضوء")}.`],
 [t("بئر يعقوب")]:[`${t("تعرّف إلى الكنيسة في بلاطة")}.`,`${t("قارن محيط البئر بالصورة التاريخية")}.`],
 [t("تل الرميدة")]:[`${t("ابدأ بتحديد موضع التل بالنسبة إلى مدينة الخليل")}.`,`${t("ناقش كيف يميّز الأثريون بين طبقات الاستيطان")}.`,`${t("اختم برسم يربط تضاريس المكان بنشأة التجمعات السكنية")}.`]
 };
 return `<h2>${t("مسار مقترح للزيارة")}</h2><ol>`+ (stops[s.name_ar]||[]).map(stop=>'<li>'+esc(stop)+'</li>').join('')+'</ol>';
}
function site(data){
 const {site:s,tours,guesthouses}=data.MongoDB,{stats,reviews}=data.PostgreSQL,{nearby,guides}=data.Neo4j;
 return `<section class="section"><a href="#/">${language==="en"?"←":"→"} ${t("دليل الوجهات")}</a><div class="intro"><small>`+esc(city(s.city_id))+' / '+esc(s.tags.join(`${t("،")} `))+'</small><h1>'+esc(s.name_ar)+'</h1>'+(s.name_ar===t("سبسطية")?sebastiaAlbum():placePhoto(s))+'<p>'+esc(s.description_ar)+`</p></div><div class="content"><div><h2>${t("عن المكان وتراثه")}</h2><p>`+esc(s.description_ar)+'</p>'+(s._id===catalog.sites[0]._id?`<p>${t("تحتفظ البلدة القديمة بنسيج عمراني تشكّل في العصر المملوكي، وتكشف أسواقها وحاراتها علاقة التجارة بالحياة اليومية حول الحرم الإبراهيمي. أُدرجت على قائمة التراث العالمي عام ٢٠١٧")}. <a class="under" href="https://whc.unesco.org/en/list/1565/">${t("صفحة الموقع لدى اليونسكو")}</a></p>`:'')+itinerary(s)+`<h2>${t("جولات مع المرشدين")}</h2>`+offers(tours,'tours')+`<h2>${t("بيوت الضيافة")}</h2>`+offers(guesthouses,'guesthouses')+`<h2>${t("تقييمات الزوار")}</h2>`+reviews.map(r=>'<div class="review"><b class="stars">'+arabic(r.rating)+` / ${t("٥")} ★</b><p>`+esc(r.body)+'</p></div>').join('')+(reviews.length?'':`${t("كن أول من يقيّم خدمة بعد إكمال حجزها")}.`)+`</div><aside class="facts"><h2>${t("دليل الزيارة")}</h2><p>`+esc(s.opening_info)+`</p><dl><div><dt>${t("زيارات مكتملة")}</dt><dd>`+arabic(stats.visits)+`</dd></div><div><dt>${t("متوسط التقييم")}</dt><dd>`+(stats.mean_rating?arabic(stats.mean_rating)+` / ${t("٥")}`:t("لا تقييمات"))+`</dd></div></dl><h3>${t("مرشدون يخدمون المنطقة")}</h3><p>`+esc(guides.map(g=>g.name).join(`${t("،")} `)||t("لا يوجد مرشد مدرج"))+`</p><h3>${t("مواقع قريبة")}</h3>`+nearby.map(n=>'<a class="under" href="'+linkSite(n.id)+'">'+esc(n.name)+'</a>').join(' · ')+(nearby.length?'':`${t("لا توجد مواقع مرتبطة حاليًا")}.`)+'</aside></div></section>';
}
function bookingForm(kind,id){
 if(!me){pending={kind,id};return auth();}
 const stay=kind==='guesthouses',o=item(kind,id);
 modal(stay?t("حجز إقامة"):t("حجز جولة"),'<div class="ticket"><strong>'+esc(o.name_ar)+'</strong>'+esc(stay?o.amenities.join(' · '):arabic(o.price_ils)+` ${t("شيكل")}`)+'</div><form id="booking" data-kind="'+kind+'" data-id="'+esc(id)+`"><label>${t("نوع الموعد")}<select name="mode"><option value="demo">${t("تجربة فورية للحجز والتقييم")}</option><option value="scheduled">${t("تحديد موعد مستقبلي")}</option></select></label><div id="dates" hidden><label>`+(stay?t("موعد الوصول"):t("موعد الجولة"))+'<input type="datetime-local" name="at"></label>'+(stay?`<label>${t("موعد المغادرة")}<input type="datetime-local" name="departure"></label>`:'')+`</div><button class="primary">${t("إرسال طلب الحجز")}</button></form>`);
 const form=$('#booking');form.elements.mode.onchange=()=>{const active=form.elements.mode.value==='scheduled';$('#dates').hidden=!active;for(const input of $('#dates').querySelectorAll('input'))input.required=active;};
}
function action(label,act,id){return '<button class="secondary" data-act="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';}
function bookings(rows){
 return `<section class="section"><h1>${t("حجوزاتي")}</h1><p>${t("تابع طلبات الجولات والإقامات هنا. تتيح لك التجربة محاكاة تأكيد مقدم الخدمة وتسجيل اكتمال الزيارة")}.</p>`+rows.map(b=>{
 const o=item(b.offering_type,b.offering_id),due=new Date(b.departure_at||b.service_at)<=new Date();
 return '<article class="card"><small>'+esc(states[b.status])+' · '+(b.offering_type==='tours'?t("جولة"):t("إقامة"))+'</small><h3>'+esc(o?.name_ar)+'</h3><p>'+esc(date(b.service_at))+(b.departure_at?' — '+esc(date(b.departure_at)):'')+'</p><a class="under" href="'+linkSite(b.site_id)+`">${t("تفاصيل الموقع")}</a> `+(b.status==='requested'?action(t("تأكيد الحجز التجريبي"),'confirm',b.id):'')+(b.status==='confirmed'&&due?action(t("تسجيل اكتمال الزيارة"),'complete',b.id):'')+(['requested','confirmed'].includes(b.status)?action(t("إلغاء الحجز"),'cancel',b.id):'')+(b.status==='completed'&&!b.rating?action(t("قيّم الخدمة"),'review',b.id):'')+(b.rating?`<p>${t("تقييمك")} ★ `+arabic(b.rating)+` / ${t("٥")} · `+esc(b.body)+'</p>':'')+'</article>';}).join('')+(rows.length?'':`<p>${t("لم تحجز بعد")}. <a class="under" href="#/">${t("استكشف الوجهات")}</a></p>`)+'</section>';
}
function analytics(a){
 const ranking=(title,rows,label,field,max)=>'<article class="card"><h2>'+title+'</h2>'+rows.map(r=>'<div class="rank"><span>'+esc(label(r))+'</span><b>'+arabic(r[field])+'</b><progress value="'+Number(r[field])+'" max="'+max+'"></progress></div>').join('')+(rows.length?'':`${t("لا توجد بيانات بعد")}.`)+'</article>';
 const quarters=[t("كانون الثاني – آذار"),t("نيسان – حزيران"),t("تموز – أيلول"),t("تشرين الأول – كانون الأول")];
 return `<section class="section"><h1>${t("إحصاءات السياحة")}</h1><p>${t("تُحسب الزيارات عند إكمال الحجز. تجمع هذه اللوحة تجارب الزوار على هذه النسخة")}.</p><div class="intro"><h2>${t("رضا الزوار")}</h2><strong>`+ (a.satisfaction.total?arabic(100*a.satisfaction.positive/a.satisfaction.total)+t("٪"):'—')+`</strong><p>${t("من التقييمات أعطت الخدمة أربع نجوم أو خمسًا. المتوسط")} `+(a.satisfaction.mean?arabic(a.satisfaction.mean):'—')+` ${t("من ٥ عبر")} `+arabic(a.satisfaction.total)+` ${t("تقييمات")}.</p></div><div class="grid">`+ranking(t("المواقع الأكثر زيارة"),a.most_visited,r=>item('sites',r.site_id)?.name_ar,'visits',a.most_visited[0]?.visits||1)+ranking(t("مواسم الذروة"),a.peak_quarters,r=>quarters[r.quarter-1],'visits',a.peak_quarters[0]?.visits||1)+ranking(t("تقييمات المرشدين"),a.guide_ratings,r=>item('guides',r.guide_id)?.name_ar,'rating',5)+ranking(t("تقييمات المواقع"),a.site_ratings,r=>item('sites',r.site_id)?.name_ar,'rating',5)+'</div></section>';
}
async function route(){
 const rev=++revision,path=location.hash.slice(1)||'/';
 try{if(path==='/'){home();}else if(path==='/bookings'&&!me){view.innerHTML=`<section class="section"><h1>${t("حجوزاتي")}</h1><p>${t("سجّل الدخول لعرض حجوزاتك وتقييماتك")}.</p><button class="primary" data-act="login">${t("تسجيل الدخول")}</button></section>`;}else{
 const page=path==='/bookings'?bookings:path==='/analytics'?analytics:path.startsWith('/site/')?site:null;
 if(!page){location.hash='/';return;}
 const data=await api(page===site?'sites/'+encodeURIComponent(path.split('/')[2]):path.slice(1));
 if(rev!==revision)return;view.innerHTML=page(data);}
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+path || (path.startsWith('/site/') && a.hash==='#/'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches) view.firstElementChild?.animate([{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
 window.scrollTo({top:0,behavior:'instant'});
 }catch(e){if(rev===revision)view.textContent=e.message;}
}
$('#close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{if(!dialog.open)pending=null;});
$('#account').onclick=()=>me?modal(t("حساب الزائر"),'<p>'+esc(me.name)+`</p><button class="primary" data-act="logout">${t("تسجيل الخروج")}</button>`):auth();
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-act]');if(!b||b.disabled)return;
 const act=b.dataset.act,id=b.dataset.id;
 if(act==='explore'){ $('#search').focus();return;}
 if(act==='login'||act==='register')return auth(act==='register');
 if(act==='book')return bookingForm(b.dataset.kind,id);
 if(act==='review')return modal(t("تقييم الخدمة"),'<form id="rating" data-id="'+esc(id)+`"><label>${t("النجوم")}<select name="rating">`+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+arabic(n)+' ★</option>').join('')+`</select></label><label>${t("تعليقك")}<textarea name="body" maxlength="600" required></textarea></label><button class="primary">${t("حفظ تقييمي")}</button></form>`);
 b.disabled=true;
 try{if(act==='logout'){await api('logout',{});me=null;account();dialog.close();}
 else await api('bookings/'+id+'/'+act,{});await route();}
 catch(e){modal(t("تعذّر تنفيذ الطلب"),'<p>'+esc(e.message)+'</p>');}finally{b.disabled=false;}
});
document.addEventListener('submit',async event=>{
 event.preventDefault();const f=event.target,button=event.submitter;if(!button||button.disabled)return;button.disabled=true;
 const data=Object.fromEntries(new FormData(f));
 try{if(f.id==='auth'){me=await api(button.value,{...data,interests:new FormData(f).getAll('interest').map(value => ({Archaeology:'آثار',Crafts:'حرف',Architecture:'عمارة'}[value] ?? value))});account();
 if(pending){const p=pending;pending=null;return bookingForm(p.kind,p.id);}}
 if(f.id==='booking'){const schedule=data.mode==='scheduled';await api('bookings',{kind:f.dataset.kind,offering:f.dataset.id,at:schedule?new Date(data.at).toISOString():null,departure:schedule&&data.departure?new Date(data.departure).toISOString():null});location.hash='/bookings';}
 if(f.id==='rating')await api('bookings/'+f.dataset.id+'/review',{rating:Number(data.rating),body:data.body});
 dialog.close();await route();}catch(e){$('.error').textContent=e.message;}finally{button.disabled=false;}
});
async function start(){try{[catalog,me]=await Promise.all([api('catalog'),api('me')]);findSites=await createSiteSearch(catalog);account();await route();}catch(e){view.textContent=e.message;}}
window.addEventListener('hashchange',route);start();






