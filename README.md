<h1 align="center">
  <img src="project/docs/images/atlas-cover.png" width="100%" alt="أطلس التراث الفلسطيني · Palestinian Heritage Atlas">
</h1>

<p align="center" dir="rtl">
  <a href="https://multi-database-heritage-atlas.vercel.app/"><strong>افتح الأطلس</strong></a> ·
  <a href="#التشغيل-المحلي">التشغيل المحلي</a> ·
  <a href="hosted-site/Heritage-Atlas-Presentation.pdf">الشرائح</a> ·
  <a href="hosted-site/Heritage-Atlas-Report.pdf">التقرير</a>
</p>

<div dir="rtl">

**أطلس التراث الفلسطيني** دليل تفاعلي يضمّ 15 وجهة في القدس والخليل وبيت لحم ونابلس. اختر مدينة على الخريطة، وتعرّف إلى معالمها، واحجز جولة مع مرشد محلي أو إقامة في بيت ضيافة.

تجمع النسخة المحلية بيانات من أربع قواعد في صفحة واحدة تعرض تفاصيل المكان والمرشدين والمواقع القريبة وتقييمات الزوّار.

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

افتح [الأطلس المحلي](http://127.0.0.1:8765/) وافحص تطابق المعرّفات بين القواعد.

</div>

```sh
docker compose run --rm app audit
```

<div dir="rtl">

تعني نتيجة `ok` أن المراجع سليمة. يحصي الفحص **16 موقعًا** لأن [العيّنة](project/docs/sample-ids.md) تحتفظ بخان الوكالة المؤرشف إلى جانب الوجهات الـ15 النشطة. وتضمّ 14 جولة و5 مرشدين و5 بيوت ضيافة.

لإيقاف الخدمات مع حفظ البيانات، شغّل <code dir="ltr">docker compose down</code>.

[دليل التشغيل وحل المشكلات](project/docs/running.md) · [خطوات العرض المباشر](project/docs/demo.md) · [نتائج الاختبارات](project/docs/demo-check.md)

## كيف تتكوّن صفحة المكان؟

يستقبل [خادم الويب](project/web/server.py) طلبًا واحدًا لصفحة المكان. تفحص [خدمة التطبيق](project/app/service.py) النسخة المحفوظة في Redis. إذا لم تجدها، تجمع البيانات من القواعد الثلاث الأخرى وتحفظ النتيجة لمدة 90 ثانية.

| قاعدة البيانات | ما تضيفه إلى صفحة البلدة القديمة في الخليل |
| --- | --- |
| [MongoDB](project/db/mongo/queries.js) | وصف الموقع، جولتا ريم وسليم، وبيوت الضيافة |
| [Neo4j](project/db/neo4j/coverage.cypher) | الأماكن القريبة والمرشدون الذين يغطّونها |
| [PostgreSQL](project/db/postgres/schema.sql) | الزيارات المكتملة ومتوسط التقييم وأبرز المراجعات |
| [Redis](project/db/redis/keys.md) | نسخة سريعة للطلب التالي، مع مفاتيح منفصلة للجلسات وقوائم الجولات |

يُسجَّل إكمال الحجز والزيارة معًا في PostgreSQL. بعدها تُبطَل نسخة الصفحة في Redis وتُحدَّث علاقة الزيارة في Neo4j. يشرح [مخطط المعمارية](project/docs/architecture.md) كيف تُستأنف المزامنة إذا تعذّر تحديث الرسم البياني.

## دليل المشروع

- **التصميم** · [المتطلبات](project/docs/requirements.md) · [نموذج البيانات والفهارس](project/docs/data-model.md) · [اختيار القواعد والمقايضات](project/docs/decisions.md)
- **التنفيذ** · [الواجهة](project/web/) · [خدمات التطبيق](project/app/) · [استعلامات القواعد](project/db/) · [الاختبارات](project/tests/) · [النسخة المنشورة](hosted-site/)
- **التجارب** · [بحث عمارة الخليل](project/docs/data-model.md#تجربة-البحث-عن-عمارة-الخليل-بالعربية) · [البحث الدلالي وعنقود MongoDB](hosted-site/BONUS.md) · [تصميم الواجهة](project/docs/frontend-design.md)
- **الفريق** · [مؤمن ومعاذ وتقي ومؤيد](CONTRIBUTIONS.md) · [سجل التحقق](project/docs/verification.md)

</div>
