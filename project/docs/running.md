# تشغيل أطلس التراث الفلسطيني

[التثبيت من الصفر](../../README.md#التشغيل-المحلي) · [بيانات العيّنة](sample-ids.md) · [خطة العرض](demo.md) · [نتائج البروفة](demo-check.md)

نفّذ أوامر Docker من المجلد الذي يحتوي على [compose.yaml](../../compose.yaml). على جهاز جديد تحتاج إلى Docker يعمل بحاويات Linux مع Compose v2 أو أحدث يدعم الخيار `--wait`. تتضمّن صورة التطبيق Python ومكتبات الاتصال بالقواعد.

## البدء وإعادة التشغيل

على Windows ينشئ [برنامج البدء](../../start-demo.ps1) ملف `.env` من [.env.example](../../.env.example) عند غيابه. يشغّل الخدمات، ويحمّل العيّنة إذا كان الكتالوج فارغًا، ثم يقرأ صفحة مكان للتحقق من اتصال التطبيق بالقواعد الأربع. استخدم الخيار `-NoBrowser` للاكتفاء برسالة `Ready`.

```powershell
.\start-demo.ps1 -Docker -NoBrowser
```

على أي نظام، بعد [إعداد العيّنة](../../README.md#التشغيل-المحلي) تكفي الأوامر التالية لاستئناف العمل وفحص المراجع.

```sh
docker compose up -d --wait web redis
docker compose run --rm app audit
docker compose ps
```

| الخدمة | العنوان |
| --- | --- |
| واجهة الأطلس | [127.0.0.1:8765](http://127.0.0.1:8765/) |
| فحص خادم الويب | [/health](http://127.0.0.1:8765/health) |
| الكتالوج | [/api/catalog](http://127.0.0.1:8765/api/catalog) |
| Neo4j Browser | [localhost:7474](http://localhost:7474/) باسم `neo4j` وكلمة `GRAPH_PASSWORD` من ملف `.env` |

لإيقاف الخدمات شغّل `docker compose down`. تبقى بيانات PostgreSQL وMongoDB وNeo4j في وحدات التخزين. قد تحتاج إلى تسجيل الدخول من جديد بعد إعادة إنشاء حاوية Redis.

### تحديث نسخة أقدم

أعد بناء الصورتين بعد سحب تغييرات التطبيق أو الكتالوج. على Windows شغّل `docker compose build app web` ثم `.\start-demo.ps1 -Docker`. يضيف البرنامج السجلات الناقصة إذا تعرّف على معرّفات العيّنة القديمة. يتجنّب التحديث التلقائي عند وجود معرّفات مخصّصة في كتالوج غير فارغ.

لتحديث عيّنة المشروع يدويًا بعد التأكد من بياناتها، نفّذ الأوامر التالية. يحتفظ `seed` بالحجوزات والتقييمات السابقة.

```sh
docker compose build app web
docker compose up -d --wait postgres mongo graph redis
docker compose run --rm app seed
docker compose up -d --wait web
docker compose run --rm app audit
```

## قراءة صفحة من القواعد الأربع

### شاهد أثر Redis

بعد تحميل العيّنة وقبل فتح البلدة القديمة في المتصفح، شغّل الأوامر التالية في PowerShell خلال 90 ثانية.

```powershell
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$site = docker compose run --rm app id site 1 | ConvertFrom-Json
docker compose run --rm app site $site
docker compose run --rm app site $site
docker compose run --rm app cache-info $site
```

تظهر `cache_status` بقيمة `miss` في القراءة الأولى و`hit` في الثانية. إذا كانت الصفحة محفوظة مسبقًا، انتظر 90 ثانية دون فتحها ثم كرّر القراءتين. من الواجهة يعرض قسم «كيف وصلتك هذه الصفحة؟» زمن كل قراءة وحالة الذاكرة.

لتجربة تعطل Redis **على بيئة اختبار منفصلة**، احتفظ بقيمة `$site` السابقة وشغّل ما يلي.

```powershell
docker compose stop redis
try {
    docker compose run --rm --no-deps app site $site
} finally {
    docker compose start redis
}
```

تعود الصفحة من القواعد الثلاث بحالة `bypass`. يحتاج الدخول والحجز إلى Redis لحفظ الجلسات. يشرح [دليل المعمارية](architecture.md) زمن التعافي وكيف تتجاوز خدمة الويب محاولات الاتصال المتكررة.

### استعلام الخليل

```sh
docker compose run --rm app search 00000000-0000-0000-0000-0000000f4241 عمارة ar
```

يشغّل الأمر تجميع MongoDB على المدينة والتصنيف واللغة. للبلدة القديمة جولتان ولحارة العقابة جولة واحدة. تعرض [خطة التنفيذ](data-model.md#تجربة-البحث-عن-عمارة-الخليل-بالعربية) الفهارس المستخدمة. في الواجهة تُطبّق الفلاتر على الكتالوج المحمّل في المتصفح.

### حجز جولة وتقييمها

المثال التالي يضيف حجزًا فوريًا لنور مع ريم ويغيّر إحصاءات العيّنة. استخدم قاعدة تجريبية. أعِد استعمال معرّف الحجز الذي يرجعه `request-booking` لبقية الخطوات في نافذة PowerShell نفسها.

```powershell
$visitor = docker compose run --rm app id visitor 1 | ConvertFrom-Json
$tour = docker compose run --rm app id tour 1 | ConvertFrom-Json
$booking = docker compose run --rm app request-booking $visitor tours $tour | ConvertFrom-Json
docker compose run --rm app confirm-booking $booking
docker compose run --rm app complete-booking $booking
docker compose run --rm app add-review $booking 5 "أعجبني شرح المرشدة لتفاصيل السوق"
docker compose run --rm app booking $booking
docker compose run --rm app analytics
```

يمكن إلغاء الحجز المطلوب أو المؤكّد باستخدام `cancel-booking`. لحجز إقامة استخدم `guesthouses` ومعرّف بيت الضيافة. للحجز المستقبلي أضف `--at` وموعدًا بصيغة ISO 8601 يتضمن فرق التوقيت. لا يُقبل التقييم إلا بعد اكتمال الزيارة.

## الاختبارات والتشخيص

شغّل اختبارات التكامل على عيّنة جديدة **قبل إضافة حجوزات يدوية**. تقارن بعض الاختبارات الزيارات ومتوسطات التقييم بقيم محدّدة في العيّنة.

```sh
docker compose run --rm --entrypoint python app project/tests/integration.py
```

- **تعذّر فتح الموقع** · افحص `docker compose ps` و`docker compose logs --tail=50 web`. يحتاج الخادم إلى المنفذ 8765 ويحتاج Neo4j إلى 7474 و7687.
- **الكتالوج ناقص** · افحص [/api/catalog](http://127.0.0.1:8765/api/catalog) ثم راجع خطوات تحديث العيّنة. يفحص `audit` المراجع بين القواعد الدائمة، ويُفحص Redis بقراءة الصفحة.
- **زيارات غير متزامنة** · بعد استعادة Neo4j شغّل `docker compose run --rm app sync` ثم `docker compose run --rm app audit`.
- **قراءة الجداول** · افتح `docker compose exec postgres psql -U atlas -d atlas` وجرّب [استعلامات العرض](demo.md).
- **اختبارات الواجهة والاستضافة** · راجع [إعداد Playwright](frontend-design.md#التشغيل-والتحقق) و[فحوص الإصدار](demo-check.md#إعادة-التحقق-وحدود-البروفة).

## التشغيل دون Docker

<details>
<summary>بيئة Windows مجهّزة مسبقًا</summary>

يحتاج [local.ps1](../../local.ps1) إلى مجلد برامج وبيانات مهيّأ خارج المستودع. عيّن `ATLAS_RUNTIME` إلى ذلك المجلد الذي يحتوي على `venv` وملفات الخدمات وبياناتها. يستخدم المشغّل نسخة Java الموجودة تحت `java` عند توفّرها.

```powershell
$env:ATLAS_RUNTIME = 'C:\path\to\work'
.\local.ps1 audit
.\local.ps1 analytics
.\local.ps1 web
```

يستخدم `local.ps1 web` المنفذ 8765 افتراضيًا. يفتح `.\start-demo.ps1` البيئة المجهّزة على [المنفذ 8766](http://127.0.0.1:8766/) ويحاول تشغيل Docker عند غيابها. على البيئة المجهّزة يستخدم Neo4j المنفذ 57474 للمتصفح و57687 لاتصال Bolt.

</details>

<details>
<summary>إعداد Python والخدمات يدويًا</summary>

استخدم Python 3.11 وقاعدة PostgreSQL 16.6 فارغة باسم `atlas` وMongoDB 7.0.28 وNeo4j Community 5.26.0 وRedis. تستخدم نسخة Compose الإصدار 7.4 من Redis، واستُخدم الإصدار 5.0.14.1 في تجربة Windows الأصلية. يفترض المثال تشغيل الخدمات على منافذها الافتراضية.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:PGHOST='localhost'
$env:PGDATABASE='atlas'
$env:PGUSER='atlas'
$env:PGPASSWORD=Read-Host 'Local PostgreSQL password' -MaskInput
$env:MONGO_URI='mongodb://localhost:27017'
$env:GRAPH_URI='bolt://localhost:7687'
$env:GRAPH_PASSWORD=Read-Host 'Local Neo4j password' -MaskInput
$env:REDIS_URL='redis://localhost:6379/0'
$env:PYTHONUTF8='1'
.\.venv\Scripts\python project/app/atlas.py seed
.\.venv\Scripts\python project/app/atlas.py --help
.\.venv\Scripts\python project/web/server.py
```

يتطلب خيار `-MaskInput` نسخة حديثة من PowerShell تدعمه.

</details>

## الاستضافة

يقدّم [Vercel](https://multi-database-heritage-atlas.vercel.app/) الواجهة من [hosted-site/assets](../../hosted-site/assets/) ويوجّه طلبات `/api/` و`/health` إلى [خدمة Sites](https://palestine-heritage-atlas-main.wael2yasser3.chatgpt.site/). يشترك الرابطان في الحسابات عبر D1 ولكل رابط جلسة مستقلة. تتطلب تغييرات الكتالوج وخدمة الحسابات نشر حزمة [hosted-site](../../hosted-site/) على Sites أيضًا. يفحص [مسار GitHub Actions](../../.github/workflows/atlas.yml) البناء والملفات والبحث والدخول والحجز، ويظل النشر خطوة منفصلة.
