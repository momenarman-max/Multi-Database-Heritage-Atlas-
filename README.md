<h1 align="center">
  <img src="project/docs/images/atlas-cover.png" width="100%" alt="أطلس التراث الفلسطيني · Palestinian Heritage Atlas">
</h1>

<p align="center" dir="rtl">
  <a href="https://multi-database-heritage-atlas.vercel.app/"><strong>افتح الأطلس</strong></a> ·
  <a href="#audit">فحص المراجع</a> ·
  <a href="#دليل-التجارب">دليل التجارب</a> ·
  <a href="#التشغيل-المحلي">التشغيل المحلي</a> ·
  <a href="hosted-site/Heritage-Atlas-Presentation.pdf">الشرائح</a> ·
  <a href="hosted-site/Heritage-Atlas-Report.pdf">التقرير</a>
</p>

<div dir="rtl">

**أطلس التراث الفلسطيني** دليل تفاعلي يضمّ 15 وجهة في القدس والخليل وبيت لحم ونابلس. اختر مدينة على الخريطة، وتعرّف إلى معالمها، واحجز جولة مع مرشد محلي أو إقامة في بيت ضيافة.

تجمع النسخة المحلية بيانات من أربع قواعد في صفحة واحدة تعرض تفاصيل المكان والمرشدين والمواقع القريبة وتقييمات الزوّار.

</div>

<p align="center">
  <a href="https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/releases/tag/atlas-demo"><img src="project/docs/images/atlas-film.jpg" width="100%" alt="فيلم الأطلس من الفكرة إلى أول زيارة، 7 دقائق و24 ثانية"></a>
</p>
<p align="center" dir="rtl">
  <a href="https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/releases/tag/atlas-demo"><strong>الفيلم وفهرس المشاهد</strong></a> ·
  <a href="https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/releases/download/atlas-demo/Heritage-Atlas-1080p.mp4">تنزيل الفيلم بدقّة 1080p</a> ·
  <a href="https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/releases/download/atlas-demo/Heritage-Atlas.ar.srt">الترجمة العربية</a>
</p>

<div dir="rtl">

## من سوق القزازين إلى البلدة القديمة

في «اكتشف الأماكن»، اترك المدينة والتراث على «الكل» واكتب **بدي أتفرّج على شغل الزجاج اليدوي**. يقترح الأطلس سوق القزازين ثم البلدة القديمة في الخليل.

افتح المحطة الثانية واختر جولة فورية. سجّل الدخول أو أنشئ حسابًا تجريبيًا. من «حجوزاتي» أكّد الحجز، ثم سجّل اكتمال الزيارة وأضف تقييمك. راقب أثرهما في «إحصاءات السياحة».

</div>

<p align="center" dir="ltr">
  <img src="project/docs/images/jerusalem-desktop.jpg" width="77%" alt="قبة الصخرة في القدس على شاشة الحاسوب">
  <img src="project/docs/images/hebron-mobile.jpg" width="21%" alt="حارة العقابة في الخليل على الهاتف">
</p>
<p align="center" dir="rtl">
  <a href="project/docs/images/palestine-map.png">الخريطة</a> ·
  <a href="project/docs/images/hebron-two-stop.png">المحطّتان</a> ·
  <a href="project/docs/images/hebron-visit-route.png">مسار الزيارة</a> ·
  <a href="project/docs/credits.md">مصادر الصور</a>
</p>

<div dir="rtl">

<a name="تشغيل-واجهة-الويب-على-جهاز-جديد"></a>

## التشغيل المحلي

**لعرض تكامل القواعد الأربع، شغّل الأطلس محليًا.** تتصل واجهة Vercel و[نسخة Sites](https://palestine-heritage-atlas-main.wael2yasser3.chatgpt.site/) بخدمة مشتركة تحفظ الحسابات والحجوزات والتقييمات في D1. بيانات التجربة المحلية مستقلة عنهما.

استخدم Docker مع حاويات Linux وإصدار من Compose يدعم <code dir="ltr">--wait</code>. [نزّل المشروع](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/archive/refs/heads/main.zip) وفك الضغط، أو استنسخه بالأوامر التالية.

</div>

```sh
git clone --depth 1 https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-.git atlas
cd atlas
```

<div dir="rtl">

**على Windows** افتح PowerShell في مجلد `compose.yaml` وشغّل الأمر التالي. يجهّز البرنامج الإعدادات والعيّنة ويفتح المتصفح.

</div>

```powershell
.\start-demo.ps1 -Docker
```

<div dir="rtl">

**على Linux وmacOS** نفّذ الخطوات التالية من جذر المشروع.

</div>

```sh
test -f .env || cp .env.example .env
docker compose build app web
docker compose up -d --wait \
  postgres mongo graph redis
docker compose run --rm app seed
docker compose up -d --wait web
```

<div dir="rtl">

افتح [الأطلس المحلي](http://127.0.0.1:8765/). تضمّ [العيّنة](project/docs/sample-ids.md) 15 وجهة نشطة و14 جولة و5 مرشدين و5 بيوت ضيافة.

لإيقاف الخدمات مع حفظ البيانات، شغّل <code dir="ltr">docker compose down</code>.

[دليل التشغيل وحل المشكلات](project/docs/running.md) · [خطوات العرض المباشر](project/docs/demo.md) · [نتائج الاختبارات](project/docs/demo-check.md)

## Audit

**كيف نكتشف جولة تشير إلى موقع مفقود؟** يخزّن MongoDB معرّفات مواقع الجولة، ويربط Neo4j المرشد بالمواقع التي يغطّيها. يتحقّق [فحص المراجع](project/app/audit.py) من وجود كل موقع ومن علاقة `COVERS` بينه وبين المرشد.

يقارن الفحص أيضًا معرّفات المواقع والمرشدين وبيوت الضيافة بين القاعدتين، ويتحقّق من المدينة المرتبطة بكل موقع. يتأكّد من أنّ كل حجز في PostgreSQL يشير إلى موقع موجود وإلى جولة أو بيت ضيافة في MongoDB. ويطابق معرّفات الزوّار بين PostgreSQL وNeo4j، ثم يقارن أزواج الزائر والموقع المسجّلة في الزيارات بعلاقات `VISITED`. يقرأ الفحص البيانات من دون تعديلها ولا يفحص محتوى Redis.

**على العيّنة السليمة** شغّل الأمر التالي بعد تجهيز القواعد. تظهر النتيجة في الدقيقة **02:50** من [الفيلم](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/releases/tag/atlas-demo).

</div>

```sh
docker compose run --rm app audit
```

```json
{"references": "ok", "sites": 16}
```

<div dir="rtl">

يظهر **16** لأن الفحص يشمل خان الوكالة المؤرشف إلى جانب الوجهات الـ15 النشطة.

**عند فقدان مرجع** أضفنا في بيئة اختبار معزولة جولة تشير إلى موقع غير موجود. أبلغ الفحص عن مشكلتين للجولة نفسها. الموقع مفقود، ولا توجد علاقة تغطية تربطه بالمرشد. اختصرنا معرّف الجولة في السطر التالي.

</div>

```text
ValueError: Reference audit: tour site 6ffb2d4c… | guide coverage 6ffb2d4c…
```

<div dir="rtl">

بعد حذف جولة الاختبار عاد الفحص إلى `ok`. لتكرار ذلك على عيّنة معزولة، شغّل [اختبار المرجع المفقود](project/tests/integration.py#L129-L134). يضيف الاختبار الجولة مؤقتًا، وينجح إذا اكتشف الفحص الخطأ، ثم يحذف الجولة.

</div>

```sh
docker compose run --rm --entrypoint python app project/tests/integration.py Integration.test_missing_reference
```

<div dir="rtl">

## كيف تتكوّن صفحة المكان؟

يستقبل [خادم الويب](project/web/server.py) طلبًا واحدًا لصفحة المكان. تفحص [خدمة التطبيق](project/app/service.py) النسخة المحفوظة في Redis. إذا لم تجدها، تجمع البيانات من القواعد الثلاث الأخرى وتحفظ النتيجة لمدة 90 ثانية.

| قاعدة البيانات | ما تضيفه إلى صفحة البلدة القديمة في الخليل |
| --- | --- |
| [MongoDB](project/db/mongo/queries.js) | وصف الموقع، جولتا ريم وسليم، وبيوت الضيافة |
| [Neo4j](project/db/neo4j/coverage.cypher) | الأماكن القريبة والمرشدون الذين يغطّونها |
| [PostgreSQL](project/db/postgres/schema.sql) | الزيارات المكتملة ومتوسط التقييم وأبرز المراجعات |
| [Redis](project/db/redis/keys.md) | نسخة سريعة للطلب التالي، مع مفاتيح منفصلة للجلسات وقوائم الجولات |

يُسجَّل إكمال الحجز والزيارة معًا في PostgreSQL. بعدها تُبطَل نسخة الصفحة في Redis وتُحدَّث علاقة الزيارة في Neo4j. يشرح [مخطط المعمارية](project/docs/architecture.md) كيف تُستأنف المزامنة إذا تعذّر تحديث الرسم البياني.

## دليل التجارب

| التجربة | ما يمكن التحقّق منه | التنفيذ والنتائج |
| --- | --- | --- |
| MongoDB Replica Set | تتطابق وثائق الوجهات الـ15 النشطة على ثلاث عمليات `mongod` مستقلة على جهاز واحد. | [إعداد العُقد](hosted-site/bonus/replica_demo.py#L49-L90) · [خطوات التشغيل](hosted-site/BONUS.md) |
| الانتخاب التلقائي | عند إيقاف الـPrimary تنتخب العقدتان الباقيتان بديلًا. نكتب تعديلًا بتأكيد الأغلبية ثم نقرأه من الـSecondary. | [تجربة التوقّف](hosted-site/bonus/replica_demo.py#L91-L106) · [نتيجة التجربة](hosted-site/bonus/README.md#عنقود-mongodb-المحلي) |
| البحث الدلالي | يبحث Orama في متجهات أوصاف المواقع داخل المتصفح. يقود سؤال الزجاج اليدوي إلى سوق القزازين. | [فهرس البحث](hosted-site/assets/semantic-search.js) · [اختبار أربع عبارات](hosted-site/bonus/check-search.mjs) |
| فحص المراجع | يكشف `audit` الجولة المرتبطة بموقع مفقود. | [الكود](project/app/audit.py) · [مثال النجاح والفشل](#audit) |
| إصدارات صفحات Redis | إذا تغيّر إصدار الصفحة أثناء تجميعها، يرفض Redis تخزين النسخة القديمة. | [رفع الإصدار](project/db/redis/invalidate.lua) · [شرط التخزين](project/db/redis/store.lua) · [الاختبار](project/tests/integration.py#L147-L163) |
| تكامل القواعد | تشمل الاختبارات دورة الحجز والتقييم وإبطال النسخة المخزّنة والقراءة عند تعذّر الاتصال بـRedis. | [اختبارات التكامل الـ14](project/tests/integration.py) · [نتائج البروفة](project/docs/demo-check.md) |

أُضيف الفيلم وشرح الفحص ودليل التجارب بعد العرض. يمكن مراجعة [نسخة الكود التي اختُبرت](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/tree/1e57428ac37cd0a94f71ddd890974b27356e8dea).

## دليل المشروع

- **التصميم** · [المتطلبات](project/docs/requirements.md) · [نموذج البيانات والفهارس](project/docs/data-model.md) · [اختيار القواعد والمقايضات](project/docs/decisions.md)
- **التنفيذ** · [الواجهة](project/web/) · [خدمات التطبيق](project/app/) · [استعلامات القواعد](project/db/) · [الاختبارات](project/tests/) · [النسخة المنشورة](hosted-site/)
- **التجارب** · [بحث عمارة الخليل](project/docs/data-model.md#تجربة-البحث-عن-عمارة-الخليل-بالعربية) · [البحث الدلالي وعنقود MongoDB](hosted-site/BONUS.md) · [تصميم الواجهة](project/docs/frontend-design.md)
- **الفريق** · [مؤمن ومعاذ وتقي ومؤيد](CONTRIBUTIONS.md) · [سجل التحقق](project/docs/verification.md)

</div>
