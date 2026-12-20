# فريق أطلس التراث الفلسطيني

[صفحة المشروع](README.md) · [شرائح العرض](hosted-site/Heritage-Atlas-Presentation.pdf) · [تجربة القواعد الأربع](project/docs/demo-check.md)

يتقاسم أعضاء الفريق العرض بالتساوي، خمس دقائق لكل عضو. تستند الأدوار أدناه إلى ملفات المشروع وطلبات الدمج وسجل الاختبارات.

| العضو | الجزء الذي يعرضه | المثال العملي |
| --- | --- | --- |
| [معاذ](https://github.com/m0athio) | PostgreSQL والحجوزات | متى تصبح الزيارة مؤهلة للتقييم؟ |
| [تقي](https://github.com/taqio0) | MongoDB ومعمارية النظام | كيف نصل من وثيقة المكان إلى الجولات المرتبطة به؟ |
| [مؤمن](https://github.com/momenarman-max) | Neo4j وعلاقات الوجهات | لماذا يظهر سوق القزازين ضمن اقتراحات نور؟ |
| [مؤيد](https://github.com/I8ueue) | Redis والواجهة والتحليلات | ماذا يتغيّر بين قراءتين للصفحة وبعد إضافة تقييم؟ |

## معاذ · الحجز والتقييم

- تحقّق من [دورة الحجز #5](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/5) و[تجربة الزائر #11](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/11). ظلّ عدد الزيارات 3 بعد التأكيد وارتفع إلى 4 عند الإكمال. رفع تقييم بخمس نجوم المتوسط من 4.00 إلى 4.25. رُفض التقييم المبكر والتقييم المكرّر من تبويب ثانٍ.
- راجع [تسجيل الزيارات #31](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/31) و[تجربة العرض #32](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/32). تجمع معاملة PostgreSQL بين تحديث حالة الحجز وحفظ حدث الزيارة، ويمنع قيد التفرّد تسجيل تقييمين للحجز نفسه.
- ساهم في [دعم اللغات #36](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/36) و[إضافة معالم القدس #40](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/40) و[البحث عن المواقع الدينية #41](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/41).

## تقي · نموذج المستندات والمعمارية

- نفّذ عمليات الإنشاء والقراءة والتعديل والحذف يدويًا في `mongosh` على مرشد تجريبي. يوثّق [طلب الدمج #1](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/1) نموذج الكتالوج وتجميع البحث والفهارس. كان نموذج العيّنة وأمر `seed` والاستعلام جزءًا من أساس المشروع.
- يوضّح [مخطط المعمارية](project/docs/architecture.md) مسار قراءة صفحة المكان وتحديث الوصف وإبطال النسخة المخزنة. شملت أعمال الكتالوج [ترقية سجل كنيسة المهد #10](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/10) و[اختبارات ثبات المعرّفات وربط البحث بالواجهة #24](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/24).
- توسّعت [تجربة النسخ المتماثل #30](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/30) لتقارن الوجهات على الأعضاء الثلاثة وتختبر الكتابة بعد انتخاب رئيس جديد. توثّق [بروفة القواعد الأربع #44](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/44) نتيجة الخليل الحالية، جولتين للبلدة القديمة وجولة لحارة العقابة. استخدمت [التجربة الأقدم #17](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/issues/17#issuecomment-7353285284) عيّنة سبقت إضافة جولة الحارة.

## مؤمن · الرسم البياني والتكامل

- أضاف [استعلامات Neo4j ومعرّفات العيّنة](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/commit/c26bc8fb5c511526d841389e326a54a098f1ba71). يقارن [استعلام التغطية](project/db/neo4j/coverage.cypher) المرشدين، ويستخدم [استعلام التوصية](project/db/neo4j/recommend.cypher) الزيارات والاهتمامات المشتركة.
- ربط نتائج البحث بعلاقات القرب في [مسار الاكتشاف من محطتين](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/commit/04dddb3467c4d3fa506a5d0538ff2520aca3f6e6). يعرض البحث عن حرفة الزجاج سوق القزازين ثم البلدة القديمة في الخليل.
- أضاف [دعم الدخول عبر Vercel وفحوص الإصدار](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/commit/04cb08902e8b50afc507a62ce654b92467d47a95) للتأكد من توافق الواجهة مع الخدمة المنشورة.

## مؤيد · الواجهة والذاكرة المؤقتة

- اختبر [زمن قراءة الصفحة #14](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/issues/14) و[إبطال النسخة بعد التقييم #15](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/issues/15) و[سلوك الموقع عند توقف Redis #16](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/issues/16).
- أضاف في [طلب الدمج #19](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/19) نافذة مدّتها خمس ثوانٍ تتجاوز فيها قراءات الصفحات Redis بعد أول فشل. يستمر التطبيق في محاولة إبطال الصفحة عند الكتابة.
- طوّر [الخريطة ومعرض الأماكن #25](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/pull/25) و[افتتاحية الأطلس ومشاهد المدن](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/commit/5a08f4125a29fe71386a571e109dbfa02dd15e42) و[عرض الصور والمراجعات في صفحة المكان](https://github.com/momenarman-max/Multi-Database-Heritage-Atlas-/commit/eda8c1832f7d52d0bb29239373713200512c3ab2).

في اختبار Docker بتاريخ 14 ديسمبر 2026، أعادت القراءات الثلاث للبلدة القديمة حالة `bypass` وثلاث زيارات بينما كانت Redis متوقفة.

| إعداد Redis | القراءة الأولى | الثانية | الثالثة |
| --- | --- | --- | --- |
| نافذة التجاوز مفعّلة | 2.03 ث | 0.02 ث | 0.02 ث |
| `REDIS_RETRY_SECONDS=0` | 4.04 ث | 3.03 ث | 3.03 ث |

بعد عودة Redis ظهرت `miss` ثم `hit`.

## أدوات التطوير

استُخدمت أدوات ذكاء اصطناعي في تطوير المشروع وتوثيقه واختباره. في [تجربة MongoDB](project/docs/verification.md) نفّذ تقي عمليات CRUD يدويًا، وتولّى المساعد البرمجي تشغيل العيّنة وفحص الفهارس وتنفيذ التجميع ومراجعة نتائجه وتحديث مخطط المعمارية.
