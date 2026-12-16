const requested = new URLSearchParams(location.search).get('lang');
let saved;
try { saved = localStorage.getItem('atlas-language'); } catch {}
export const language = ['ar', 'en'].includes(requested) ? requested : saved === 'en' ? 'en' : 'ar';
if (requested === language) {
  try { localStorage.setItem('atlas-language', language); } catch {}
}
export const locale = language === 'en' ? 'en-GB' : 'ar-PS';
const translations = {
    "القدس": "Jerusalem",
    "سلمى": "Salma",
    "دار الياسمين": "Jasmine House",
    "قبة الصخرة": "Dome of the Rock",
    "البلدة القديمة في القدس": "Old City of Jerusalem",
    "باب العامود": "Damascus Gate",
    "متحف الآثار الفلسطيني": "Palestine Archaeological Museum",
    "من درجات باب العامود إلى أسواق البلدة القديمة، تأمّل زخارف قبة الصخرة واكتشف آثار فلسطين في متحف روكفلر.": "From the steps of Damascus Gate to the Old City markets, discover the tiles of the Dome of the Rock and the archaeology of Palestine at the Rockefeller Museum.",
    "تعلو القبة الذهبية بناءً مثمّنًا في ساحات المسجد الأقصى. تزيّن واجهاته بلاطات زرقاء وكتابات تحيط بالنوافذ.": "A golden dome crowns an octagonal building in the Al-Aqsa compound. Blue tiles and inscriptions frame its windows.",
    "خلف أسوار القدس تتفرّع أزقة حجرية بين الأسواق المسقوفة. في سوق العطارين تختلط رائحة التوابل والقهوة بأصوات الباعة.": "Behind Jerusalem’s walls, stone lanes lead to covered markets. In the spice market, the scent of spices and coffee mingles with vendors’ calls.",
    "درجات حجرية تقود إلى باب العامود في السور الشمالي للقدس. بين البرجين مدخل تتفرّع منه الطرق نحو أسواق البلدة القديمة.": "Stone steps lead to Damascus Gate in the northern wall of Jerusalem. Between two towers, a passage branches into the Old City markets.",
    "يضم متحف الآثار الفلسطيني، المعروف بمتحف روكفلر، قطعًا أثرية من فترات مختلفة من تاريخ فلسطين. تحيط أروقة حجرية ببركة في فناء المتحف.": "The Palestine Archaeological Museum, also known as the Rockefeller Museum, holds artefacts from different eras of Palestinian history. Stone arcades surround a courtyard pool.",
    "تأمّل القبة من الساحة.": "View the dome from the courtyard.",
    "تتبّع أضلاع المبنى الثمانية.": "Trace the eight sides of the building.",
    "لاحظ الزخارف الزرقاء حول النوافذ.": "Notice the blue patterns around the windows.",
    "ابدأ من مدخل السوق.": "Start at the market entrance.",
    "تأمّل الأقواس فوق الدكاكين.": "Look at the arches above the shops.",
    "تعرّف إلى العطارة في السوق.": "Discover the spice trade.",
    "انظر إلى البوابة من أعلى الدرج.": "View the gate from the top of the steps.",
    "قارن بين البرجين على جانبي المدخل.": "Compare the two towers flanking the gate.",
    "تتبّع تفرّع الطرق نحو الأسواق.": "Follow the paths to the markets.",
    "تأمّل الواجهة الحجرية للمتحف.": "Study the stone façade of the museum.",
    "تتبّع الأروقة حول البركة.": "Follow the arcades around the pool.",
    "قارن بين القطع الأثرية من عصور مختلفة.": "Compare artefacts from different periods.",
    "قبة الصخرة · القدس": "Dome of the Rock · Jerusalem",
    "مسار قبة الصخرة مع سلمى": "Dome of the Rock with Salma",
    "البلدة القديمة في القدس · القدس": "Old City of Jerusalem · Jerusalem",
    "مسار البلدة القديمة في القدس مع سلمى": "Old City of Jerusalem with Salma",
    "باب العامود · القدس": "Damascus Gate · Jerusalem",
    "مسار باب العامود مع سلمى": "Damascus Gate with Salma",
    "متحف الآثار الفلسطيني · القدس": "Palestine Archaeological Museum · Jerusalem",
    "مسار متحف الآثار الفلسطيني مع سلمى": "Palestine Archaeological Museum with Salma",
  "مسار اكتشاف من محطتين": "A two-stop discovery walk",
  "ابدأ بالوجهة الأقرب لوصفك، ثم استكشف مكانًا مرتبطًا بها في دليل المدينة.": "Start at the place that matches your description, then explore a linked place in the same city.",
  "في سوق القزازين بالخليل تستكشف تراث صناعة الزجاج اليدوي وأسواق الحرفيين والواجهات الحجرية.": "Explore the heritage of hand-blown glass, artisan shops and stone storefronts in the Glassmakers’ Market in Hebron.",
  "طريقة البحث": "Search method",
  "بالاسم أو التهجئة": "Name or spelling",
  "بمعنى الوصف": "Meaning of the description",
  "صف التجربة التي تريدها": "Describe the experience you are looking for",
  "جارٍ تحميل نموذج البحث…": "Loading the search model…",
  "تعذّر تحميل النموذج. أعد المحاولة أو ابحث بالاسم.": "Could not load the model. Retry or search by name.",
  "أعد المحاولة": "Retry",
  "وجهات قريبة من وصفك": "Places related to your description",
  "قيد الطلب": "Requested",
  "مؤكد": "Confirmed",
  "مكتمل": "Completed",
  "ملغى": "Cancelled",
  "تعذر تنفيذ الطلب. حاول مرة أخرى": "The request could not be completed. Please try again",
  "حسابي": "My account",
  "دخول الزوار": "Visitor sign-in",
  "إنشاء حساب زائر": "Create a visitor account",
  "تسجيل الدخول": "Sign in",
  "الاسم": "Name",
  "البريد الإلكتروني": "Email address",
  "كلمة المرور": "Password",
  "اهتماماتك": "Your interests",
  "آثار": "Archaeology",
  "حرف": "Crafts",
  "عمارة": "Architecture",
  "إنشاء الحساب": "Create account",
  "دخول": "Sign in",
  "لدي حساب": "I already have an account",
  "إنشاء حساب جديد": "Create a new account",
  "البلدة القديمة في الخليل": "Hebron Old City",
  "البلدة القديمة في الخليل والحرم الإبراهيمي · صورة تاريخية من مكتبة الكونغرس": "Hebron Old City and the Ibrahimi Mosque · Historical photograph, Library of Congress",
  "سوق القزازين": "Glassmakers’ Market",
  "من حرفة المدينة: الزجاج الخليلي": "A local craft: Hebron glass",
  "حارة العقابة": "Al-Aqaba Quarter",
  "حارة العقابة التاريخية · الخليل": "Historic Al-Aqaba Quarter · Hebron",
  "كنيسة المهد": "Church of the Nativity",
  "كنيسة المهد · بيت لحم": "Church of the Nativity · Bethlehem",
  "شارع النجمة": "Star Street",
  "شارع النجمة · بيت لحم": "Star Street · Bethlehem",
  "بيت ساحور القديمة": "Beit Sahour Old Town",
  "داخل بيت في بيت ساحور · صورة تاريخية": "Inside a house in Beit Sahour · Historical photograph",
  "البلدة القديمة في نابلس": "Nablus Old City",
  "زقاق في البلدة القديمة بنابلس · تصوير": "An alley in Nablus Old City · Photo by",
  "سبسطية": "Sebastia",
  "الأعمدة الحجرية في سبسطية": "Stone columns in Sebastia",
  "المسجد الصلاحي الكبير": "Great Mosque of Nablus",
  "مئذنة المسجد الصلاحي الكبير · صورة تاريخية": "Minaret of the Great Mosque · Historical photograph",
  "بئر يعقوب": "Jacob’s Well",
  "بئر يعقوب نحو ١٨٩٠–١٩٠٠ · مكتبة الكونغرس": "Jacob’s Well, circa 1890–1900 · Library of Congress",
  "تل الرميدة": "Tell Rumeida",
  "بقايا البركة الغربية في تل الرميدة · الخليل": "Remains of the western pool at Tell Rumeida · Hebron",
  "الساحة ومركز الاستعلامات": "The town square and visitor information centre",
  "القبة والمئذنة في محيط مسجد النبي يحيى": "Dome and minaret near the Mosque of Nabi Yahya",
  "الحرم الإبراهيمي · الخليل": "Ibrahimi Mosque · Hebron",
  "من ساحة سبسطية": "Sebastia town square",
  "محيط مسجد النبي يحيى في سبسطية": "Around the Mosque of Nabi Yahya in Sebastia",
  "دير مار سابا · شرق بيت لحم": "Mar Saba Monastery · East of Bethlehem",
  "إيقاف العرض": "Pause slideshow",
  "تشغيل العرض": "Play slideshow",
  "دليل السياحة التراثية في فلسطين · حجوزات تجريبية": "Palestinian heritage travel guide · Demo bookings",
  "اكتشف فلسطين": "Discover Palestine",
  "على مهل": "at your own pace",
  "تجوّل بين أسواق الخليل وأزقة نابلس وحارات بيت لحم. اختر موقعًا وتعرّف إلى حكايته ومرشديه وبيوت الضيافة القريبة": "Explore Hebron’s markets, the alleys of Nablus and the old quarters of Bethlehem. Choose a place to discover its stories, guides and nearby guesthouses",
  "استكشف الوجهات": "Explore destinations",
  "دليل الوجهات": "Destination guide",
  "ابحث عن موقع": "Search for a place",
  "اسم الموقع أو وصفه": "Place name or description",
  "المدينة": "City",
  "كل المدن": "All cities",
  "التراث": "Heritage",
  "كل الأنواع": "All types",
  "وجهات مطابقة": "matching destinations",
  "،": ",",
  "استكشف الموقع": "Explore this place",
  "جرّب تغيير المدينة أو نوع التراث": "Try changing the city or heritage type",
  "المرشد": "Guide",
  "العربية والإنجليزية": "Arabic and English",
  "جولة مشي في": "Walking tour of",
  "شيكل": "ILS",
  "احجز الجولة": "Book a tour",
  "احجز الإقامة": "Book a stay",
  "لا تتوفر خيارات مسجّلة في هذا الموقع حاليًا": "There are currently no listed options for this place",
  "ابدأ عند مدخل السوق واقرأ شكل القوس الحجري": "Start at the market entrance and look at the shape of the stone arch",
  "تتبّع مع المرشد كيف تتفرع الحارات عن طريق السوق": "Follow the guide through the lanes branching off the market street",
  "توقّف عند واجهة حانوت وناقش صلة الحرفة بالمكان": "Stop at a shopfront and discuss how the craft relates to the place",
  "تعرّف إلى تسمية السوق مع المرشد": "Ask your guide how the market got its name",
  "قارن واجهات المحال ومداخلها": "Compare shopfronts and entrances",
  "اسأل عن الحرف التي يتذكّرها أهل السوق": "Ask about the crafts remembered by local traders",
  "تأمّل شكل الزقاق من مدخله": "Look down the alley from its entrance",
  "قارن الأقواس والأبواب على امتداد الحارة": "Compare the arches and doors along the lane",
  "ارسم مخططًا بسيطًا للعلاقة بين الطريق والفناء": "Sketch how the street connects to the courtyard",
  "ابدأ من الساحة وتأمّل واجهة الكنيسة": "Start in the square and look at the church façade",
  "تعرّف إلى باب التواضع عند المدخل": "Find the Door of Humility at the entrance",
  "تتبّع صفوف الأعمدة في الصحن": "Follow the rows of columns through the nave",
  "ابدأ من واجهة حجرية تطل على الطريق": "Start at a stone façade facing the street",
  "تتبّع تفاصيل الأبواب والنوافذ": "Look closely at the doors and windows",
  "قارن بين استعمال الطابق الأرضي والعلوي": "Compare how the ground and upper floors are used",
  "انطلق من أحد أزقة البلدة": "Set out from one of the old town’s alleys",
  "تعرّف إلى خشب الزيتون واستخداماته في الحرفة المحلية": "Learn how olive wood is used in local crafts",
  "استمع إلى حكاية عن انتقال الحرفة بين الأجيال": "Listen to a story about passing a craft from one generation to the next",
  "تتبّع مسارًا يربط السوق بالخانات": "Follow a route linking the market with its historic inns",
  "لاحظ كيف يتغير إيقاع الشارع بين المحال والأفنية": "Notice how the street changes between shops and courtyards",
  "ناقش دور الحرفيين في حياة السوق": "Discuss the role of artisans in market life",
  "ابدأ من ساحة البلدة": "Start in the town square",
  "تأمّل المئذنة وبقايا الكنيسة المحيطة بمسجد النبي يحيى": "Look at the minaret and the church remains around the Mosque of Nabi Yahya",
  "انتقل إلى الموقع الأثري لتتبّع صفوف الأعمدة": "Continue to the archaeological site and follow the rows of columns",
  "ابدأ بمدخل المسجد الشرقي": "Start at the eastern entrance of the mosque",
  "تأمّل المئذنة وبركة الوضوء": "Look at the minaret and the ablution pool",
  "تعرّف إلى الكنيسة في بلاطة": "Visit the church in Balata",
  "قارن محيط البئر بالصورة التاريخية": "Compare the well’s surroundings with the historical photograph",
  "ابدأ بتحديد موضع التل بالنسبة إلى مدينة الخليل": "Locate the hill in relation to Hebron",
  "ناقش كيف يميّز الأثريون بين طبقات الاستيطان": "Discuss how archaeologists distinguish layers of settlement",
  "اختم برسم يربط تضاريس المكان بنشأة التجمعات السكنية": "Finish with a sketch connecting the terrain with early settlement",
  "مسار مقترح للزيارة": "Suggested itinerary",
  "عن المكان وتراثه": "Heritage and history",
  "تحتفظ البلدة القديمة بنسيج عمراني تشكّل في العصر المملوكي، وتكشف أسواقها وحاراتها علاقة التجارة بالحياة اليومية حول الحرم الإبراهيمي. أُدرجت على قائمة التراث العالمي عام ٢٠١٧": "The old city retains an urban fabric shaped in the Mamluk period. Its markets and lanes reveal how trade and everyday life grew around the Ibrahimi Mosque. It was inscribed on the World Heritage List in 2017",
  "صفحة الموقع لدى اليونسكو": "View the UNESCO listing",
  "جولات مع المرشدين": "Guided tours",
  "بيوت الضيافة": "Guesthouses",
  "تقييمات الزوار": "Visitor reviews",
  "٥": "5",
  "كن أول من يقيّم خدمة بعد إكمال حجزها": "Be the first to review a service after completing your booking",
  "دليل الزيارة": "Visitor guide",
  "زيارات مكتملة": "Completed visits",
  "متوسط التقييم": "Average rating",
  "لا تقييمات": "No ratings",
  "مرشدون يخدمون المنطقة": "Guides serving the area",
  "لا يوجد مرشد مدرج": "No guide listed",
  "مواقع قريبة": "Nearby places",
  "لا توجد مواقع مرتبطة حاليًا": "No linked places yet",
  "حجز إقامة": "Book a stay",
  "حجز جولة": "Book a tour",
  "نوع الموعد": "Booking time",
  "تجربة فورية للحجز والتقييم": "Try booking and reviewing now",
  "تحديد موعد مستقبلي": "Schedule a future visit",
  "موعد الوصول": "Arrival",
  "موعد الجولة": "Tour date and time",
  "موعد المغادرة": "Departure",
  "إرسال طلب الحجز": "Request booking",
  "حجوزاتي": "My bookings",
  "تابع طلبات الجولات والإقامات هنا. تتيح لك التجربة محاكاة تأكيد مقدم الخدمة وتسجيل اكتمال الزيارة": "Track your tours and stays here. In this demo you can confirm a booking on behalf of the provider and mark a visit as complete",
  "جولة": "Tour",
  "إقامة": "Stay",
  "تفاصيل الموقع": "Destination details",
  "تأكيد الحجز التجريبي": "Confirm demo booking",
  "تسجيل اكتمال الزيارة": "Mark visit as complete",
  "إلغاء الحجز": "Cancel booking",
  "قيّم الخدمة": "Rate the service",
  "تقييمك": "Your rating",
  "لم تحجز بعد": "You have no bookings yet",
  "لا توجد بيانات بعد": "No data yet",
  "كانون الثاني – آذار": "January – March",
  "نيسان – حزيران": "April – June",
  "تموز – أيلول": "July – September",
  "تشرين الأول – كانون الأول": "October – December",
  "إحصاءات السياحة": "Tourism statistics",
  "تُحسب الزيارات عند إكمال الحجز. تجمع هذه اللوحة تجارب الزوار على هذه النسخة": "Visits count when a booking is completed. This dashboard summarises visitor activity on this edition of the atlas",
  "رضا الزوار": "Visitor satisfaction",
  "٪": "%",
  "من التقييمات أعطت الخدمة أربع نجوم أو خمسًا. المتوسط": "of reviews gave the service four or five stars. The average is",
  "من ٥ عبر": "out of 5 across",
  "تقييمات": "reviews",
  "المواقع الأكثر زيارة": "Most visited places",
  "مواسم الذروة": "Peak seasons",
  "تقييمات المرشدين": "Guide ratings",
  "تقييمات المواقع": "Destination ratings",
  "سجّل الدخول لعرض حجوزاتك وتقييماتك": "Sign in to see your bookings and reviews",
  "حساب الزائر": "Visitor account",
  "تسجيل الخروج": "Sign out",
  "تقييم الخدمة": "Rate the service",
  "النجوم": "Stars",
  "تعليقك": "Your review",
  "حفظ تقييمي": "Save my review",
  "تعذّر تنفيذ الطلب": "Request failed",
  "أطلس التراث الفلسطيني": "Palestinian Heritage Atlas",
  "أطلس التراث": "Heritage Atlas",
  "التنقل": "Navigation",
  "جارٍ تحميل الدليل": "Loading the guide",
  "منصة تعليمية · بيانات الحجز تجريبية": "Educational platform · Demo booking data",
  "إغلاق": "Close",
  "تحقّق من بيانات الطلب": "Please check your request details",
  "تعذّر إنشاء الحساب بهذا البريد": "An account could not be created with this email address",
  "تحقق من البريد وكلمة المرور": "Please check your email and password",
  "سجّل الدخول أولًا": "Please sign in first",
  "تعذّر تحديث الحجز في حالته الحالية": "This booking cannot be updated in its current state",
  "تعذّر الاتصال بالخدمة": "Unable to connect to the service",
  "الخليل": "Hebron",
  "بيت لحم": "Bethlehem",
  "نابلس": "Nablus",
  "أسواق حجرية تتفرع من الطريق الرئيس إلى حارات الحرفيين.": "Stone markets branch off the main road into the artisans’ quarters.",
  "وصف صورة مقترحة": "Suggested photo description",
  "المواعيد بالتنسيق في نموذج العرض": "Arrange visit times in the demo.",
  "محطات للمشي بين متاجر الحرف وتفاصيل الواجهات القديمة.": "Walk between craft shops and discover details of their historic façades.",
  "مسار يقرأ الأقواس والأفنية من مستوى الشارع.": "Explore the arches and courtyards from street level.",
  "تقع الكنيسة عند ساحة المهد في بيت لحم. يقود باب التواضع إلى صحن تصطف فيه الأعمدة، وتحت الهيكل تقع مغارة الميلاد.": "The church stands on Manger Square in Bethlehem. The Door of Humility leads into a column-lined nave. Beneath the sanctuary lies the Grotto of the Nativity.",
  "كنسية المهد": "Nativity Church",
  "ساحة المهد": "Manger Square",
  "مغارة الميلاد": "Grotto of the Nativity",
  "كنيسة الميلاد": "Church of the Nativity",
  "جولة مشي لملاحظة الأبواب الحجرية والنوافذ المطلة على الطريق.": "A walking route past stone doorways and windows overlooking the street.",
  "محطة للتعرّف إلى الحكايات المحلية وحرفة خشب الزيتون.": "Discover local stories and the tradition of olive-wood carving.",
  "مسار بين الخانات والأسواق يركّز على تاريخ الحرفة المحلية.": "A route through historic inns and markets tracing the history of local crafts.",
  "خان الوكالة": "Khan al-Wakala",
  "وقفة عند الفناء لفهم دور الخان في حركة التجار.": "Stop in the courtyard to explore how this inn served travelling merchants.",
  "موقع أثري في الخليل يتيح التعرّف إلى جذور الاستيطان القديم في المدينة.": "An archaeological site in Hebron that reveals the city’s early settlement history.",
  "شمال غرب نابلس، تجمع سبسطية بين آثار المدينة الرومانية وساحة البلدة التاريخية. يطل مسجد النبي يحيى على الساحة، وتنتصب أعمدة حجرية في الموقع الأثري.": "Northwest of Nablus, Sebastia brings together Roman ruins and a historic town square. The Mosque of Nabi Yahya overlooks the square, and rows of stone columns stand at the archaeological site.",
  "سبستية": "Sebastiya",
  "سبسطيا": "Sebastya",
  "اعمدة رومانية": "Roman columns",
  "مسجد النبي يحيى": "Mosque of Nabi Yahya",
  "عند الطرف الشرقي للبلدة القديمة في نابلس يلتقي شارع النصر وشارع الخان قرب المدخل الشرقي للمسجد. تتوسط فناؤه بركة وضوء وتعلو واجهته الشمالية مئذنة أسطوانية.": "At the eastern edge of Nablus Old City, Al-Nasr Street meets Khan Street near the mosque’s eastern entrance. An ablution pool occupies the courtyard, and a cylindrical minaret rises on the north side.",
  "الجامع الكبير": "Great Mosque",
  "جامع نابلس": "Nablus Mosque",
  "مسجد الصلاحية": "Al-Salahi Mosque",
  "تقع البئر في سرداب الكنيسة في بلاطة شرق نابلس. تحفظ الصورة التاريخية مشهد البئر في أواخر القرن التاسع عشر.": "The well lies in the crypt of a church in Balata, east of Nablus. A historical photograph shows its surroundings in the late nineteenth century.",
  "بير يعقوب": "Jacobs Well",
  "كنيسة بئر يعقوب": "Church of Jacob’s Well",
  "بئر السامرية": "Samaritan Woman’s Well",
  "ريم": "Reem",
  "جولات مشي": "Walking tours",
  "مرشد محلي تجريبي": "Local demo guide",
  "صورة تعريفية للمرشد": "Guide profile photo",
  "سليم": "Salim",
  "ليلى": "Layla",
  "أمير": "Amir",
  "دار الساحة": "Dar al-Saha",
  "غرفة مزدوجة": "Double room",
  "إفطار": "Breakfast",
  "إنترنت": "Internet access",
  "بيت ضيافة تجريبي قريب من مسار الزيارة": "A demo guesthouse near the visitor route",
  "فناء البيت": "House courtyard",
  "بيت الرواق": "Beit al-Riwaq",
  "دار النجمة": "Dar al-Najma",
  "نُزل الخان": "Khan Inn",
  "مسار البلدة القديمة في الخليل مع ريم": "Hebron Old City with Reem",
  "مسار البلدة القديمة في الخليل مع سليم": "Hebron Old City with Salim",
  "مسار سوق القزازين مع ريم": "Glassmakers’ Market with Reem",
  "مسار كنيسة المهد مع ليلى": "Church of the Nativity with Layla",
  "مسار بيت ساحور القديمة مع ليلى": "Beit Sahour Old Town with Layla",
  "مسار البلدة القديمة في نابلس مع أمير": "Nablus Old City with Amir",
  "مسار تل الرميدة مع سليم": "Tell Rumeida with Salim",
  "مسار سبسطية مع أمير": "Sebastia with Amir",
  "مسار المسجد الصلاحي الكبير مع أمير": "Great Mosque of Nablus with Amir",
  "مسار بئر يعقوب مع أمير": "Jacob’s Well with Amir",
  "جارٍ تحميل الدليل…": "Loading the guide…"
};

export function t(text) {
  return language === 'en' ? translations[text] ?? text : text;
}

export function errorMessage(message) {
  if (language === 'ar' || !message) return message;
  const stem = message.replace(/\.$/, '');
  return translations[stem] ? translations[stem] + (stem === message ? '' : '.') : message;
}

// Translate only public catalogue fields. Names submitted by visitors and reviews
// are returned untouched by the API and displayed in the language they were written.
function localizePublic(value) {
  if (typeof value === 'string') return t(value);
  if (Array.isArray(value)) return value.map(localizePublic);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, field]) => [key, localizePublic(field)]));
  }
  return value;
}

export function localizeResponse(path, data) {
  if (path === 'catalog') {
    const result = localizePublic(data);
    for (const [i, site] of data.sites.entries()) {
      result.sites[i].semanticDescriptions = [site.description_ar, translations[site.description_ar]].filter(Boolean);
      const city = data.cities.find(city => city.id === site.city_id)?.name;
      const names = [site.name_ar, ...(site.aliases ?? []), ...site.tags, city].filter(Boolean);
      result.sites[i].aliases = [...new Set(names.flatMap(name => [name, translations[name] ?? name]))];
    }
    return result;
  }
  if (language === 'en' && path.startsWith('sites/')) {
    return {...data, MongoDB: localizePublic(data.MongoDB), Neo4j: localizePublic(data.Neo4j)};
  }
  return data;
}

export function initializeLanguage() {
  const root = document.documentElement;
  root.lang = language;
  root.dir = language === 'en' ? 'ltr' : 'rtl';
  if (language === 'en') {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const trimmed = node.data.trim();
      if (trimmed) node.data = node.data.replace(trimmed, t(trimmed));
    }
    document.title = t(document.title);
    for (const element of document.querySelectorAll('[aria-label]')) {
      element.setAttribute('aria-label', t(element.getAttribute('aria-label')));
    }
  }
  const next = language === 'ar' ? 'en' : 'ar';
  const toggle = document.getElementById('language');
  toggle.textContent = next === 'en' ? 'English' : 'العربية';
  toggle.lang = next;
  toggle.hreflang = next;
  const updateLink = () => {
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    toggle.href = url.href;
  };
  updateLink();
  window.addEventListener('hashchange', updateLink);
}

