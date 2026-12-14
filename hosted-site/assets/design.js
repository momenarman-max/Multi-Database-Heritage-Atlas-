"use strict";
/* Presentation only. Catalogue records, identifiers and booking APIs stay in app.js. */
const UI = (() => {
  let language = "ar",
    galleryMode = "gallery";
  try {
    const saved = localStorage.getItem("atlas-language");
    language = ["ar", "en", "fr", "es", "de"].includes(saved) ? saved : "ar";
  } catch (_) {
    /* Storage is optional. */
  }
  const extra = {"Heritage Atlas": ["Atlas du patrimoine", "Atlas del patrimonio", "Kulturerbe-Atlas"], "Palestine Heritage Atlas": ["Atlas du patrimoine palestinien", "Atlas del patrimonio palestino", "Palästinensischer Kulturerbe-Atlas"], "PALESTINE, AS IT IS LIVED": ["LA PALESTINE VÉCUE", "PALESTINA, TAL COMO SE VIVE", "PALÄSTINA, WIE ES GELEBT WIRD"], "Discover places": ["Découvrir les lieux", "Descubrir lugares", "Orte entdecken"], "Tours & stays": ["Visites et séjours", "Tours y estancias", "Touren und Aufenthalte"], "Plan a visit": ["Planifier une visite", "Planificar una visita", "Besuch planen"], "My bookings": ["Mes réservations", "Mis reservas", "Meine Buchungen"], "Tourism insights": ["Statistiques touristiques", "Estadísticas turísticas", "Tourismusstatistiken"], "Visitor sign in": ["Connexion visiteur", "Acceso de visitantes", "Besucheranmeldung"], "My account": ["Mon compte", "Mi cuenta", "Mein Konto"], "Menu": ["Menu", "Menú", "Menü"], "Close": ["Fermer", "Cerrar", "Schließen"], "Main navigation": ["Navigation principale", "Navegación principal", "Hauptnavigation"], "Skip to content": ["Aller au contenu", "Ir al contenido", "Zum Inhalt springen"], "Name": ["Nom", "Nombre", "Name"], "Email address": ["Adresse e-mail", "Correo electrónico", "E-Mail-Adresse"], "Password": ["Mot de passe", "Contraseña", "Passwort"], "Sign in": ["Se connecter", "Iniciar sesión", "Anmelden"], "Create a visitor account": ["Créer un compte visiteur", "Crear una cuenta de visitante", "Besucherkonto erstellen"], "Your interests": ["Vos intérêts", "Tus intereses", "Ihre Interessen"], "Search": ["Rechercher", "Buscar", "Suchen"], "Book now": ["Réserver", "Reservar", "Jetzt buchen"], "Requested": ["Demandée", "Solicitada", "Angefragt"], "Confirmed": ["Confirmée", "Confirmada", "Bestätigt"], "Completed": ["Terminée", "Completada", "Abgeschlossen"], "Cancelled": ["Annulée", "Cancelada", "Storniert"], "Hebron": ["Hébron", "Hebrón", "Hebron"], "Bethlehem": ["Bethléem", "Belén", "Bethlehem"], "Nablus": ["Naplouse", "Nablus", "Nablus"], "Discover its places": ["Découvrir ses lieux", "Descubrir sus lugares", "Seine Orte entdecken"], "No data yet.": ["Aucune donnée pour le moment.", "Todavía no hay datos.", "Noch keine Daten."], "Your languages": ["Vos langues", "Tus idiomas", "Ihre Sprachen"]};
  const local = en => extra[en]?.[["fr","es","de"].indexOf(language)] ?? en;
  const t = (ar, en) => language === "ar" ? ar : local(en);
  const translations = {
    "استمع إلى شرح المرشد عن مغارة الميلاد.": "Listen to the guide explain the Grotto of the Nativity.",
    "تأمّل صفوف الأعمدة في الصحن.": "Observe the rows of columns in the nave.",
    "ابدأ من باب التواضع عند مدخل الكنيسة.": "Begin at the Door of Humility at the church entrance.",
    "صحن كنيسة المهد · بيت لحم": "Nave of the Church of the Nativity · Bethlehem",
    "قناديل كنيسة المهد وأيقوناتها · بيت لحم": "Lamps and icons of the Church of the Nativity · Bethlehem",
    "شارع النجمة بعد ترميم البلدة القديمة · بيت لحم": "Star Street after the Old City restoration · Bethlehem",
    "كنيسة حقل الرعاة · بيت ساحور": "Shepherds’ Field Chapel · Beit Sahour",
    "صحن المسجد الصلاحي الكبير وبركة الوضوء · نابلس": "Courtyard and ablution fountain of the Great Mosque · Nablus",
    "زيتون معمّر على تل الرميدة · الخليل": "Old olive trees on Tel Rumeida · Hebron",
    "زقاق في البلدة القديمة · نابلس": "An alley in the Old City · Nablus",
    "فناء خان الوكالة · نابلس": "Courtyard of Khan al-Wakala · Nablus",
    "مئذنة المسجد الصلاحي الكبير · صورة تاريخية": "Minaret of the Great Mosque of Nablus · archival photograph",
    "بئر يعقوب في سرداب الكنيسة · نابلس": "Jacob’s Well in the church crypt · Nablus",
    "البلدة القديمة في الخليل": "Hebron Old City",
    "سوق القزازين": "Al Qazzazin Market",
    "حارة العقابة": "Al Aqaba Quarter",
    "كنيسة المهد": "Church of the Nativity",
    "المسجد الصلاحي الكبير": "Great Mosque of Nablus",
    "بئر يعقوب": "Jacob’s Well",
    "شارع النجمة": "Star Street",
    "بيت ساحور القديمة": "Old Beit Sahour",
    "البلدة القديمة في نابلس": "Nablus Old City",
    "خان الوكالة": "Khan Al Wakala",
    "تل الرميدة": "Tel Rumeida",
    الخليل: "Hebron",
    "بيت لحم": "Bethlehem",
    نابلس: "Nablus",
    سبسطية: "Sebastia",
    "المسرح الروماني في سبسطية · نابلس": "Roman theatre in Sebastia · Nablus",
    "دار الساحة": "Dar Al Saha",
    "بيت الرواق": "Beit Al Riwaq",
    "دار النجمة": "Dar Al Najma",
    "نُزل الخان": "Khan Guesthouse",
    ريم: "Reem",
    سليم: "Salim",
    ليلى: "Layla",
    أمير: "Amir",
    "أسواق حجرية تتفرع من الطريق الرئيس إلى حارات الحرفيين.":
      "Stone markets branch into the lanes of local craftspeople.",
    "محطات للمشي بين متاجر الحرف وتفاصيل الواجهات القديمة.":
      "A walk between craft shops and the details of old shopfronts.",
    "مسار يقرأ الأقواس والأفنية من مستوى الشارع.":
      "Discover arches and courtyards at street level.",
    "تقع الكنيسة عند ساحة المهد في بيت لحم. يقود باب التواضع إلى صحن تصطف فيه الأعمدة، وتحت الهيكل تقع مغارة الميلاد.":
      "The church stands beside Manger Square in Bethlehem. The Door of Humility leads to a column-lined nave, with the Grotto of the Nativity beneath the altar.",
    "شمال غرب نابلس، تجمع سبسطية بين آثار المدينة الرومانية وساحة البلدة التاريخية. يطل مسجد النبي يحيى على الساحة، وتنتصب أعمدة حجرية في الموقع الأثري.":
      "Northwest of Nablus, Sebastia brings together Roman ruins and the historic town square. The Mosque of Nabi Yahya overlooks the square, and stone columns stand in the archaeological site.",
    "عند الطرف الشرقي للبلدة القديمة في نابلس يلتقي شارع النصر وشارع الخان قرب المدخل الشرقي للمسجد. تتوسط فناؤه بركة وضوء وتعلو واجهته الشمالية مئذنة أسطوانية.":
      "Near the eastern entrance of the mosque, Al-Nasr and Al-Khan streets meet at the eastern edge of Nablus Old City. An ablution pool stands in its courtyard and a cylindrical minaret rises above its northern facade.",
    "تقع البئر في سرداب الكنيسة في بلاطة شرق نابلس. تحفظ الصورة التاريخية مشهد البئر في أواخر القرن التاسع عشر.":
      "The well lies in the church crypt in Balata, east of Nablus. The historical photograph shows the well in the late nineteenth century.",
    "جولة مشي لملاحظة الأبواب الحجرية والنوافذ المطلة على الطريق.":
      "A walk to discover stone doorways and windows overlooking the street.",
    "محطة للتعرّف إلى الحكايات المحلية وحرفة خشب الزيتون.":
      "An introduction to local stories and olive-wood craftsmanship.",
    "مسار بين الخانات والأسواق يركّز على تاريخ الحرفة المحلية.":
      "A route through khans and markets, exploring the history of local crafts.",
    "وقفة عند الفناء لفهم دور الخان في حركة التجار.":
      "Explore the courtyard and the khan’s role in the journeys of merchants.",
    "موقع أثري في الخليل يتيح التعرّف إلى جذور الاستيطان القديم في المدينة.":
      "An archaeological site exploring the origins of ancient settlement in Hebron.",
    "سوق في البلدة القديمة بالخليل": "A market in Hebron Old City",
    "الحرم الإبراهيمي · الخليل": "Ibrahimi Mosque · Hebron",
    "من حرفة المدينة: الزجاج الخليلي": "The craft of the city: Hebron glass",
    "حارة العقابة التاريخية · الخليل": "Historic Al Aqaba Quarter · Hebron",
    "داخل بيت في بيت ساحور · صورة تاريخية":
      "Inside a Beit Sahour home · archival photograph",
    "البلدة القديمة · نابلس": "Old City · Nablus",
    "من محيط الخان: البلدة القديمة في نابلس":
      "Around the khan: Nablus Old City",
    "بقايا البركة الغربية في تل الرميدة · الخليل":
      "Remains of the Western Pool at Tel Rumeida · Hebron",
    "المواعيد بالتنسيق في نموذج العرض":
      "Opening times arranged in this demonstration",
    "بيت ضيافة تجريبي قريب من مسار الزيارة":
      "A demonstration guesthouse near the walking route",
    "مرشد محلي تجريبي": "Demonstration local guide",
    "غرفة مزدوجة": "Double room",
    "جولات مشي": "Walking tours",
    إفطار: "Breakfast",
    إنترنت: "Wi-Fi",
    "تحتفظ البلدة القديمة بنسيج عمراني تشكّل في العصر المملوكي، وتكشف أسواقها وحاراتها علاقة التجارة بالحياة اليومية حول الحرم الإبراهيمي. أُدرجت على قائمة التراث العالمي عام ٢٠١٧. ":
      "The old city preserves an urban fabric shaped in the Mamluk period. Its markets and lanes reveal the connection between trade and everyday life around the Ibrahimi Mosque. It was inscribed on the World Heritage List in 2017. ",
    "صفحة الموقع لدى اليونسكو": "UNESCO World Heritage listing",
    "ابدأ عند مدخل السوق واقرأ شكل القوس الحجري.":
      "Begin at the market entrance and observe the stone arch.",
    "تتبّع مع المرشد كيف تتفرع الحارات عن طريق السوق.":
      "Follow your guide through the lanes branching off the market.",
    "توقّف عند واجهة حانوت وناقش صلة الحرفة بالمكان.":
      "Pause at a shopfront and explore how local crafts relate to the place.",
    "تعرّف إلى تسمية السوق مع المرشد.":
      "Discover the story behind the market’s name with your guide.",
    "قارن واجهات المحال ومداخلها.": "Compare shopfronts and their entrances.",
    "اسأل عن الحرف التي يتذكّرها أهل السوق.":
      "Ask about the crafts remembered by the people of the market.",
    "تأمّل شكل الزقاق من مدخله.":
      "Observe the shape of the alley from its entrance.",
    "قارن الأقواس والأبواب على امتداد الحارة.":
      "Compare arches and doors along the lane.",
    "ارسم مخططًا بسيطًا للعلاقة بين الطريق والفناء.":
      "Sketch the relationship between the street and courtyard.",
    "ابدأ بمشهد عام للساحة.": "Start with an overview of the square.",
    "تتبّع اتجاهات الطرق المتصلة بها.":
      "Follow the directions of the streets leading into it.",
    "ناقش دور الساحة في لقاء السكان والزوار.":
      "Explore how the square brings residents and visitors together.",
    "ابدأ من واجهة حجرية تطل على الطريق.":
      "Begin at a stone facade overlooking the street.",
    "تتبّع تفاصيل الأبواب والنوافذ.":
      "Look closely at the details of doors and windows.",
    "قارن بين استعمال الطابق الأرضي والعلوي.":
      "Compare how the ground and upper floors are used.",
    "انطلق من أحد أزقة البلدة.": "Begin in one of the town’s lanes.",
    "تعرّف إلى خشب الزيتون واستخداماته في الحرفة المحلية.":
      "Learn about olive wood and its use in local crafts.",
    "استمع إلى حكاية عن انتقال الحرفة بين الأجيال.":
      "Hear how the craft is passed between generations.",
    "تتبّع مسارًا يربط السوق بالخانات.":
      "Follow a route connecting the market to the khans.",
    "لاحظ كيف يتغير إيقاع الشارع بين المحال والأفنية.":
      "Notice the changing rhythm between shops and courtyards.",
    "ناقش دور الحرفيين في حياة السوق.":
      "Explore the role of craftspeople in market life.",
    "تأمّل مدخل الخان.": "Observe the entrance to the khan.",
    "انتقل إلى قراءة الفناء وعلاقته بالغرف المحيطة.":
      "Explore the courtyard and its relationship to the surrounding rooms.",
    "ناقش كيف خدم هذا التنظيم حركة الزوار والتجار.":
      "Consider how this layout served visitors and merchants.",
    "ابدأ بتحديد موضع التل بالنسبة إلى مدينة الخليل.":
      "Locate the hill in relation to Hebron.",
    "ناقش كيف يميّز الأثريون بين طبقات الاستيطان.":
      "Explore how archaeologists distinguish layers of settlement.",
    "اختم برسم يربط تضاريس المكان بنشأة التجمعات السكنية.":
      "Finish with a sketch linking the terrain to early settlements.",
    "تابع طلبات الجولات والإقامات هنا. تتيح لك التجربة محاكاة تأكيد مقدم الخدمة وتسجيل اكتمال الزيارة.":
      "Follow your tours and stays here. This demonstration lets you simulate provider confirmation and record completed visits.",
    "تُحسب الزيارات عند إكمال الحجز. تجمع هذه اللوحة بيانات العينة وتجارب الزوار على هذه النسخة.":
      "Visits are counted when bookings are completed. These insights combine sample records with visits made in this demonstration.",
    "من التقييمات أعطت الخدمة أربع نجوم أو خمسًا. المتوسط ":
      "of reviews awarded four or five stars. Average ",
    "تجربة فورية للحجز والتقييم": "Immediate booking and review demonstration",
    "تحديد موعد مستقبلي": "Choose a future date",
    "سجّل الدخول لعرض حجوزاتك وتقييماتك.":
      "Sign in to see your bookings and reviews.",
    "كن أول من يقيّم خدمة بعد إكمال حجزها.":
      "Be the first to review a service after completing your booking.",
    "لا تتوفر خيارات مسجّلة في هذا الموقع حاليًا.":
      "No options are currently listed for this site.",
    "لا توجد مواقع مرتبطة حاليًا.": "No nearby sites are currently linked.",
    "لم تحجز بعد. ": "No bookings yet. ",
    "تعذر تنفيذ الطلب. حاول مرة أخرى.":
      "We could not complete your request. Please try again.",
    "تعذّر تحميل البيانات. تحقق من اتصال الخدمات.":
      "Could not load the data. Check the database services.",
    "تعذّر الاتصال بالخدمات. راجع حجوزاتك قبل إعادة الطلب.":
      "Could not connect to the services. Check your bookings before trying again.",
    "تعذّر الدخول بهذا البريد وكلمة المرور.":
      "The email or password is incorrect.",
    "هذا البريد مسجّل أو سبق تقييم الحجز.":
      "This email is registered, or this booking has already been reviewed.",
    "أدخل بريدًا صحيحًا وكلمة مرور من 8 إلى 128 حرفًا.":
      "Enter a valid email and a password of 8 to 128 characters.",
    "تحقق من الاسم والاهتمامات واللغة.":
      "Check your name, interests and language.",
    "المغادرة يجب أن تكون بعد الوصول.": "Departure must be after arrival.",
    "حدّد الوصول والمغادرة معًا.": "Set both arrival and departure.",
    "أدخل تقييمًا من 1 إلى 5 وتعليقًا قصيرًا.":
      "Choose a rating from 1 to 5 and write a short review.",
    "تعذّر تنفيذ الطلب. تحقق من الموعد وحالة الحجز.":
      "Check the date and booking status, then try again.",
    "محاولات دخول كثيرة. حاول بعد خمس دقائق.":
      "Too many sign-in attempts. Try again in five minutes.",
    "سجّل الدخول لإتمام الحجز.": "Sign in to complete your booking.",
    "الحجز غير موجود في حسابك.": "This booking was not found in your account.",
    "إنشاء حساب زائر": "Create a visitor account",
    "تسجيل الدخول": "Sign in",
    "إنشاء حساب جديد": "Create an account",
    "إنشاء الحساب": "Create account",
    "البريد الإلكتروني": "Email address",
    "كلمة المرور": "Password",
    اهتماماتك: "Your interests",
    "لدي حساب": "I have an account",
    الاسم: "Name",
    "حجز إقامة": "Book a stay",
    "حجز جولة": "Book a tour",
    "نوع الموعد": "Booking schedule",
    "موعد الوصول": "Arrival",
    "موعد المغادرة": "Departure",
    "موعد الجولة": "Tour date",
    "إرسال طلب الحجز": "Request booking",
    "تأكيد الحجز التجريبي": "Confirm demonstration booking",
    "تسجيل اكتمال الزيارة": "Mark visit completed",
    "إلغاء الحجز": "Cancel booking",
    "قيّم الخدمة": "Review your experience",
    "تقييم الخدمة": "Review your experience",
    "حفظ تقييمي": "Save review",
    النجوم: "Rating",
    تعليقك: "Your review",
    "تفاصيل الموقع": "Site details",
    تقييمك: "Your rating",
    "قيد الطلب": "Requested",
    مؤكد: "Confirmed",
    مكتمل: "Completed",
    ملغى: "Cancelled",
    حجوزاتي: "My bookings",
    "إحصاءات السياحة": "Tourism insights",
    "رضا الزوار": "Visitor satisfaction",
    "المواقع الأكثر زيارة": "Most visited places",
    "مواسم الذروة": "Peak seasons",
    "تقييمات المرشدين": "Guide ratings",
    "تقييمات المواقع": "Site ratings",
    "كانون الثاني – آذار": "January – March",
    "نيسان – حزيران": "April – June",
    "تموز – أيلول": "July – September",
    "تشرين الأول – كانون الأول": "October – December",
    "دليل الوجهات": "Discover places",
    "عن المكان وتراثه": "The place & its heritage",
    "مسار مقترح للزيارة": "A suggested walk",
    "جولات مع المرشدين": "Tours with local guides",
    "بيوت الضيافة": "Guesthouses",
    "تقييمات الزوار": "Visitor reviews",
    "دليل الزيارة": "Plan your visit",
    "زيارات مكتملة": "Completed visits",
    "متوسط التقييم": "Average rating",
    "مرشدون يخدمون المنطقة": "Guides covering the area",
    "مواقع قريبة": "Nearby places",
    "لا تقييمات": "No ratings yet",
    "لا يوجد مرشد مدرج": "No guide listed",
    "احجز الجولة": "Book this tour",
    "احجز الإقامة": "Book this stay",
    "العربية والإنجليزية": "Arabic & English",
    "جولة مشي في ": "Walking tour in ",
    "المرشد ": "Guide ",
    "حساب الزائر": "Visitor profile",
    "تسجيل الخروج": "Sign out",
    "دخول الزوار": "Visitor sign in",
    " · حسابي": " · My account",
    "تعذّر تنفيذ الطلب": "Request unsuccessful",
    آثار: "Archaeology",
    حرف: "Crafts",
    عمارة: "Architecture",
    شيكل: "ILS",
    "مسار ": "Walk: ",
    " مع ": " with ",
    جولة: "Tour",
    إقامة: "Stay",
    دخول: "Sign in",
    إغلاق: "Close",
    "لا توجد بيانات بعد.": "No data yet.",
    " من ٥ عبر ": " out of 5 across ",
    " تقييمات.": " reviews.",
    " / ٥": " / 5",
    "٪": "%",
  };
  // Longest-first substitution also handles catalogue tour titles assembled by the backend.
  const dictionary = Object.entries(translations).sort(
    (a, b) => b[0].length - a[0].length,
  );
  function text(value) {
    let result = String(value ?? "").replace(/[←→↓]/g, "");
    if (language !== "ar")
      for (const [ar, en] of dictionary) result = result.split(ar).join(en);
    return local(result);
  }
  function translate(root) {
    if (language !== "ar") {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (
          node.parentElement.closest(
            "script,style,[data-user-content],.review p",
          )
        )
          continue;
        const value = text(node.nodeValue);
        if (value !== node.nodeValue) node.nodeValue = value;
      }
      for (const el of root.querySelectorAll(
        "[alt],[placeholder],[aria-label]",
      )) {
        for (const attr of ["alt", "placeholder", "aria-label"])
          if (el.hasAttribute(attr))
            el.setAttribute(attr, text(el.getAttribute(attr)));
      }
    }
  }
  function chrome() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = t("أطلس التراث الفلسطيني", "Palestine Heritage Atlas");
    for (const el of document.querySelectorAll("[data-ar][data-en]"))
      el.textContent = t(el.dataset.ar, el.dataset.en);
    const toggle = document.getElementById("language");
    toggle.value = language;
    toggle.setAttribute("aria-label", t("اللغة", "Language"));
    document
      .getElementById("mainNav")
      .setAttribute("aria-label", t("التنقل الرئيسي", "Main navigation"));
    document
      .querySelector(".brand")
      .setAttribute(
        "aria-label",
        t("أطلس التراث الفلسطيني", "Palestine Heritage Atlas"),
      );
    document
      .getElementById("close")
      .setAttribute("aria-label", t("إغلاق", "Close"));
  }
  function toggleLanguage(next) {
    if (!["ar", "en", "fr", "es", "de"].includes(next)) return;
    language = next;
    try {
      localStorage.setItem("atlas-language", language);
    } catch (_) {}
    chrome();
  }
  function image(file, alt, className = "") {
    return `<img class="${className}" src="/${file}" alt="${esc(text(alt))}" width="960" height="720" loading="lazy" decoding="async">`;
  }
  const cityContent = {
    الخليل: {
      en: "Hebron",
      place: "حارة العقابة",
      ar: "حجرٌ يحفظ الذاكرة، وأسواق تعيش على إيقاع أهلها. تعرّف إلى الحارات والحرف التي تصل المكان بناسه.",
      description:
        "Stone that holds memories. Markets that follow the rhythm of their people. Discover the lanes and crafts connecting a city to its community.",
    },
    "بيت لحم": {
      en: "Bethlehem",
      place: "كنيسة المهد",
      ar: "من ساحة المهد إلى شارع النجمة، تكشف الطرقات تفاصيل مدينة تُقرأ بالمشي، بابًا بعد باب.",
      description:
        "From Manger Square to Star Street, discover a city best read on foot, one doorway at a time.",
    },
    نابلس: {
      en: "Nablus",
      place: "سبسطية",
      ar: "خانات وأفنية وأسواق. اقترب من تفاصيل الحرفة، واستمع إلى الحكايات التي تسكن البلدة القديمة.",
      description:
        "Khans, courtyards and markets. Look closer at local craftsmanship and the stories of the old city.",
    },
  };
  function home(catalogue, tours, stays, photos) {
    function cityScene(name) {
      const city = cityContent[name];
      const [photo, caption] = photos[city.place];
      return { ...city, photo, caption };
    }
    const nativity = photos["كنيسة المهد"];
    const cities = catalogue.cities.filter((c) => cityContent[c.name]);
    const sceneNames = ["الخليل", "بيت لحم", "نابلس"].filter((name) =>
      catalogue.cities.some((c) => c.name === name),
    );
    const sceneNavigation = `<div class="hero-scenes" role="group" aria-label="${t("مشاهد من فلسطين", "Scenes from Palestine")}"><p class="scene-heading">${t("نافذة على المكان", "A WINDOW INTO THE PLACE")}</p><div class="scene-options">${sceneNames
      .map((name, i) => {
        const d = cityScene(name);
        return `<button type="button" class="scene-option" data-act="hero-scene" data-file="${d.photo}" data-caption="${esc(text(d.caption))}" aria-pressed="${i === 0}" aria-label="${esc(t("اعرض مشهدًا من ", "View a scene from ") + text(name))}">${image(d.photo, "")}<span>${esc(text(name))}</span></button>`;
      })
      .join("")}</div></div>`;
    const interests = `<div class="interest-entrances"><h3>${t("من أيّ حكاية نبدأ؟", "Where does your story begin?")}</h3><div class="interest-options" role="group" aria-label="${t("استكشف حسب اهتمامك", "Explore by interest")}">${[
      ["عمارة", "في تفاصيل الحجر", "Through its stone"],
      ["حرف", "في أيدي الحرفيين", "Through its makers"],
      ["آثار", "في أثرٍ من الماضي", "Through its past"],
    ]
      .map(
        ([tag, ar, en]) =>
          `<button type="button" data-act="interest-focus" data-tag="${tag}"><span>${t(ar, en)}</span><small>${esc(text(tag))}</small></button>`,
      )
      .join("")}</div></div>`;
    return `<div class="hero-stage"><section class="cinema-hero" aria-labelledby="heroTitle"><div class="hero-words" aria-hidden="true"><span>${t("مكان", "Place")}</span><span>${t("وناس", "People")}</span></div>
      <figure class="hero-visual"><img class="hero-scene-image is-active" src="/aqaba.jpg" alt="${t("حارة العقابة التاريخية في الخليل", "Al Aqaba Quarter in Hebron")}" width="960" height="540" fetchpriority="high" decoding="async"><img class="hero-scene-image" src="/aqaba.jpg" alt="" width="960" height="540" aria-hidden="true" decoding="async"></figure>
      <div class="hero-content"><p class="eyebrow">${t("فلسطين، كما تُعاش", "PALESTINE, AS IT IS LIVED")}</p><h1 id="heroTitle" class="hero-title">${t("هنا، تستمرّ<br>الحكاية.", "A place.<br>A thousand<br><em>stories.</em>")}</h1><p>${t("حارات تحمل الذاكرة، وحرف يرويها أهلها. اكتشف التراث الحي، وخذ وقتك في التعرّف إليه.", "Walk its old streets. Meet the people who keep its crafts alive. Discover the living heritage of Palestine, at your own pace.")}</p><button class="button-light" data-act="explore">${t("استكشف فلسطين", "Explore Palestine")}</button></div>
      ${sceneNavigation}
      <div class="hero-bottom"><span class="hero-caption" aria-live="polite">${t("حارة العقابة · الخليل، فلسطين", "Al Aqaba Quarter · Hebron, Palestine")}</span><button class="text-link" data-act="introduction"><span class="hero-scroll-line" aria-hidden="true"></span>${t("للحكاية بقية", "There is more to the story")}</button></div>
    </section></div>
    <nav class="chapter-rail" aria-label="${t("فصول الصفحة", "Page chapters")}">${[
      ["introduction", "التراث الحي", "Living heritage"],
      ["explore", "الأماكن", "Places"],
      ["cities", "المدن", "Cities"],
      ["experiences", "جولات وإقامات", "Tours and stays"],
    ]
      .map(
        ([id, ar, en]) =>
          `<button type="button" data-act="jump" data-target="${id}"><span>${t(ar, en)}</span></button>`,
      )
      .join("")}</nav>
    <dl class="atlas-figures wrap">${[
      [catalogue.sites.length, "مواقع في الأطلس", "places in the atlas"],
      [catalogue.cities.length, "مدن", "cities"],
      [catalogue.guides.length, "مرشدين محليين", "local guides"],
      [catalogue.tours.length, "جولات مشي", "guided walks"],
      [catalogue.guesthouses.length, "بيوت ضيافة", "guesthouses"],
    ]
      .map(
        ([n, ar, en]) =>
          `<div><dt>${t(ar, en)}</dt><dd class="figure" data-value="${n}">${Number(n).toLocaleString(({ar:"ar-PS",en:"en-GB",fr:"fr-FR",es:"es-ES",de:"de-DE"})[language])}</dd></div>`,
      )
      .join("")}</dl>
    <section id="introduction" class="heritage-intro wrap chapter"><div class="intro-copy reveal"><p class="eyebrow">${t("ذاكرة المكان، حياة الناس", "THE LIVING HERITAGE")}</p><h2>${t("أكثر من مكان.<br>حياة تُروى.", "Not just places.<br><em>Ways of life.</em>")}</h2><p>${t("في الأزقة القديمة، خلف كل باب حكاية. في الزجاج المصنوع يدويًا، وفي تفاصيل الحجر، يبقى التراث جزءًا من الحياة اليومية.", "In the old streets, every doorway holds a story. In hand-worked glass and the details of stone, heritage remains part of everyday life.")}</p><p>${t("هذا الأطلس دعوة لتقترب: من المكان، ومن الناس الذين يعرفونه، ومن تجربة تترك فيك أثرًا.", "This atlas is an invitation to look closer: at a place, the people who know it, and the experiences that stay with you.")}</p>${interests}</div><div class="intro-mosaic"><figure class="intro-image reveal image-reveal">${image("hebron-glass.jpg", "من حرفة المدينة: الزجاج الخليلي")}<figcaption>${t("من حرفة المدينة: الزجاج الخليلي", "The craft of the city: Hebron glass")}</figcaption></figure><figure class="mosaic-detail reveal">${image("aqaba.jpg", "حارة العقابة التاريخية · الخليل")}<figcaption>${t("حكايات في الحجر.", "Stories, set in stone.")}</figcaption></figure><span class="mosaic-word" aria-hidden="true">${t("أثر.", "Traces.")}</span></div></section>
    <section class="manifesto wrap" aria-label="${t("عن الأطلس", "About the atlas")}"><div>${Tatreez.atlasVerse(catalogue)}${Tatreez.atlasMap(catalogue)}</div></section>
    ${marquee(catalogue)}
    <section id="explore" class="explore-section wrap chapter"><p class="eyebrow reveal">${t("اقترب من التفاصيل", "LOOK A LITTLE CLOSER")}</p><div class="section-label reveal"><h2 class="section-title">${t("لكل مكان حكاية.", "Every place,<br><em>a story.</em>")}</h2><p>${t("أسواق، حارات، وآثار. اختر ما يلفتك، وتعرّف إلى تفاصيله ومرشديه وخدماته القريبة.", "Markets, lanes and archaeology. Find your place, meet its guides and discover what is nearby.")}</p></div><div class="filters"><label>${t("ابحث عن موقع", "Find a place")}<input id="search" type="search" placeholder="${t("اسم الموقع أو وصفه", "A place, a craft, a story…")}"></label><fieldset class="search-method"><legend>${t("طريقة البحث", "Search method")}</legend><div class="search-method-options"><label><input type="radio" name="search-mode" value="name" checked> ${t("بالاسم أو التهجئة", "Name or spelling")}</label><label><input type="radio" name="search-mode" value="meaning"> ${t("بمعنى الوصف", "Meaning of the description")}</label></div></fieldset><label>${t("المدينة", "City")}<select id="city"><option value="">${t("كل المدن", "All cities")}</option>${catalogue.cities.map((c) => `<option value="${esc(c.id)}">${esc(text(c.name))}</option>`).join("")}</select></label><label>${t("التراث", "Your interest")}<select id="tag"><option value="">${t("كل الأنواع", "All interests")}</option>${["آثار", "حرف", "عمارة"].map((tag) => `<option value="${tag}">${text(tag)}</option>`).join("")}</select></label></div><div class="active-filters" id="activeFilters" hidden></div><div class="gallery-toolbar"><p id="count" role="status" aria-live="polite"></p><div class="gallery-view-options" role="group" aria-label="${t("طريقة عرض الأماكن", "Browse places as")}"><button type="button" data-act="gallery-view" data-mode="gallery" aria-controls="cards" aria-pressed="${galleryMode === "gallery"}"><span class="view-glyph glyph-gallery" aria-hidden="true"></span>${t("معرض الصور", "Photo gallery")}</button><button type="button" data-act="gallery-view" data-mode="notebook" aria-controls="cards" aria-pressed="${galleryMode === "notebook"}"><span class="view-glyph glyph-notebook" aria-hidden="true"></span>${t("دفتر الأماكن", "Field notes")}</button><button type="button" data-act="gallery-view" data-mode="index" aria-controls="cards" aria-pressed="${galleryMode === "index"}"><span class="view-glyph glyph-index" aria-hidden="true"></span>${t("الفهرس", "Index")}</button></div></div><div id="discovery-walk"></div><div class="editorial-gallery" id="cards" data-layout="${galleryMode}"></div></section>
    ${Tatreez.band()}
    <section id="cities" class="destinations-section chapter"><div class="wrap"><p class="eyebrow reveal">${t("مدن تُكتشف على مهل", "TAKE THE LONG WAY")}</p><div class="section-label reveal"><h2 class="section-title">${t("ثلاث مدن.<br>عوالم من الحكايات.", "Three cities.<br><em>Many worlds.</em>")}</h2><p>${t("تتغيّر المدينة، ويبقى فضول الاكتشاف. اتبع ما يلفتك من حارة إلى أخرى.", "A different rhythm in every city. Follow your curiosity from one street to the next.")}</p></div><div class="destination-story"><div class="destination-visual" aria-hidden="true">${cities
      .map((c, i) => {
        const d = cityScene(c.name);
        return `<figure data-city-image="${esc(c.id)}" class="${i === 0 ? "is-active" : ""}">${image(d.photo, "")}<figcaption>${esc(text(d.caption))}</figcaption></figure>`;
      })
      .join("")}</div><div>${cities
      .map((c) => {
        const d = cityScene(c.name);
        return `<article class="destination-chapter" data-city-chapter="${esc(c.id)}">${image(d.photo, d.caption, "city-mobile-photo")}<h3>${esc(text(c.name))}</h3>${language === "ar" ? `<span class="city-en" lang="en">${d.en}</span>` : ""}<p>${t(d.ar, d.description)}</p><button class="text-link" data-act="city-focus" data-id="${esc(c.id)}">${t("اكتشف مواقع المدينة", "Discover its places")}</button></article>`;
      })
      .join("")}</div></div></div></section>
    <section id="experiences" class="experiences-section wrap chapter"><p class="eyebrow reveal">${t("مع أهل المكان", "A LOCAL PERSPECTIVE")}</p><div class="section-label reveal"><h2 class="section-title">${t("امشِ مع الحكاية.<br>وأقم قريبًا منها.", "Walk its stories.<br><em>Stay a little longer.</em>")}</h2><p>${t("جولات مع مرشدين محليين وبيوت ضيافة قرب مسارك. اختر تجربتك من الخيارات المسجّلة في الأطلس.", "Guided walks and guesthouses near your route. Choose from the experiences listed in the atlas.")}</p></div><div class="experience-layout"><figure class="experience-photo reveal image-reveal"><div class="experience-seal" aria-hidden="true"><span>${t("مع أهل", "WITH THE")}</span><strong>${t("المكان", "LOCALS")}</strong></div>${image(...nativity)}<figcaption>${esc(text(nativity[1]))}</figcaption></figure><div><div class="experience-tabs" role="tablist" aria-label="${t("نوع التجربة", "Experience type")}"><button id="toursTab" role="tab" aria-selected="true" aria-controls="toursPanel" tabindex="0">${t("جولات مع مرشدين", "Guided walks")}</button><button id="staysTab" role="tab" aria-selected="false" aria-controls="staysPanel" tabindex="-1">${t("بيوت الضيافة", "Guesthouses")}</button></div><div class="experience-list" id="toursPanel" role="tabpanel" aria-labelledby="toursTab">${tours}</div><div class="experience-list" id="staysPanel" role="tabpanel" aria-labelledby="staysTab" hidden>${stays}</div><p class="experience-note">${t("الجولات والمرشدون وبيوت الضيافة في هذا النموذج بيانات تعليمية تجريبية.", "Tours, guides and guesthouses in this prototype are educational demonstration records.")}</p></div></div></section>
    <section class="closing-section">${image("Palestine-2013-Aerial-Mar_Saba_Monastery.jpg", "دير مار سابا · شرق بيت لحم")}<div class="closing-content reveal"><p class="eyebrow">${t("فلسطين، أقرب مما تتخيّل", "MAKE ROOM FOR DISCOVERY")}</p><h2>${t("حكايات<br>تبدأ بخطوة.", "Some stories<br>are better <em>walked.</em>")}</h2><p>${t("مكان جديد، نظرة مختلفة، وحكاية تأخذها معك.", "A new place. A different perspective. A story to take with you.")}</p><button class="button-light" data-act="explore">${t("ابحث عن حكايتك", "Find your next story")}</button></div></section>`;
  }
  /* A band of the atlas's names that runs with the reader's scrolling. Decorative: the names are listed elsewhere. */
  function marquee(catalogue) {
    const names = [
      ...catalogue.cities.map((c) => text(c.name)),
      ...catalogue.sites.map((s) => text(s.name_ar)),
    ];
    const run = names
      .map((name, i) => `<span class="${i % 3 === 1 ? "is-outline" : ""}">${esc(name)}</span><i>✦</i>`)
      .join("");
    return `<div class="marquee" aria-hidden="true"><div class="marquee-track">${run}${run}</div></div>`;
  }
  function gallery(rows, city, link, photos, summary) {
    return (
      rows
        .map((site) => {
          const photo = photos[site.name_ar];
          return `<a class="heritage-piece reveal" href="${link(site._id)}"><div class="gallery-frame">${photo ? image(photo[0], photo[1]) : ""}<span class="gallery-explore" aria-hidden="true">${t("اكتشف", "Explore")}</span><span class="frame-back" aria-hidden="true"><span class="back-mark">${esc(text(city(site.city_id)))} · ${t("فلسطين", "Palestine")}</span><span class="back-name">${esc(text(site.name_ar))}</span><span class="back-line">${esc(text(site.description_ar))}</span><span class="back-go">${t("افتح الحكاية", "Open the story")}</span></span></div><span class="piece-meta"><span>${esc(text(city(site.city_id)))}</span><span>${esc(text(site.tags.join("، ")))}</span></span><h3>${esc(text(site.name_ar))}</h3><p>${esc(text(site.description_ar))}</p>${summary(site).length ? `<span class="piece-offers">${summary(site).map((part) => `<span>${esc(part)}</span>`).join("")}</span>` : ""}</a>`;
        })
        .join("") ||
      `<p class="gallery-empty">${t("لا توجد مواقع مطابقة. جرّب تغيير المدينة أو نوع التراث.", "No matching places. Try another city or interest.")}<button type="button" class="button-olive" data-act="clear-filter" data-id="all">${t("اعرض كل الوجهات", "Show every place")}</button></p>`
    );
  }
  let revealObserver,
    cityObserver,
    sectionObserver,
    root,
    frame = 0,
    pointerFrame = 0,
    sceneRevision = 0,
    interactionController;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function cleanup() {
    revealObserver?.disconnect();
    cityObserver?.disconnect();
    sectionObserver?.disconnect();
    revealObserver = null;
    cityObserver = null;
    sectionObserver = null;
    cancelAnimationFrame(frame);
    cancelAnimationFrame(pointerFrame);
    interactionController?.abort();
    sceneRevision++;
    frame = 0;
    pointerFrame = 0;
    root = null;
  }
  function observe(scope) {
    for (const el of scope.querySelectorAll(".reveal, .tatreez-band")) {
      if (revealObserver) revealObserver.observe(el);
      else if (motion.matches || !("IntersectionObserver" in window))
        el.classList.add("is-visible");
    }
  }
  /* The header steps aside while the reader moves down the page and returns as soon as they scroll back up. */
  let lastY = 0;
  function tuck(header) {
    const y = window.scrollY,
      moved = y - lastY;
    if (Math.abs(moved) < 6) return;
    const keep =
      y < 480 ||
      header.matches(":focus-within") ||
      document.getElementById("mainNav").classList.contains("is-open");
    header.classList.toggle("is-tucked", !keep && moved > 0);
    lastY = y;
  }
  function scrollFrame() {
    frame = 0;
    const header = document.querySelector(".site-header");
    header.classList.toggle("is-scrolled", window.scrollY > 30);
    tuck(header);
    const reading = document.getElementById("readingProgress");
    if (reading) {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      reading.style.transform = `scaleX(${total > 0 ? Math.max(0, Math.min(1, window.scrollY / total)) : 0})`;
    }
    if (motion.matches || !root) return;
    const hero = root.querySelector(".cinema-hero");
    if (hero && window.scrollY < hero.offsetHeight + 100) {
      const progress = Math.max(
        0,
        Math.min(1, window.scrollY / hero.offsetHeight),
      );
      for (const image of hero.querySelectorAll(".hero-visual img"))
        image.style.transform = `translateY(${progress * 65}px) scale(${1.04 + progress * 0.065})`;
    }
  }
  function mount(scope) {
    cleanup();
    root = scope;
    interactionController = new AbortController();
    if (
      !motion.matches &&
      matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      scope.addEventListener(
        "pointermove",
        (event) => {
          const picture = event.target.closest(".gallery-frame");
          if (!picture || pointerFrame) return;
          const x = event.clientX,
            y = event.clientY;
          pointerFrame = requestAnimationFrame(() => {
            pointerFrame = 0;
            if (!picture.isConnected) return;
            const bounds = picture.getBoundingClientRect();
            const radius = Math.min(38, bounds.width / 2, bounds.height / 2);
            picture.style.setProperty(
              "--pointer-x",
              `${Math.max(radius, Math.min(bounds.width - radius, x - bounds.left))}px`,
            );
            picture.style.setProperty(
              "--pointer-y",
              `${Math.max(radius, Math.min(bounds.height - radius, y - bounds.top))}px`,
            );
            picture.classList.add("has-pointer");
          });
        },
        { signal: interactionController.signal, passive: true },
      );
      scope.addEventListener(
        "pointerout",
        (event) => {
          const picture = event.target.closest(".gallery-frame");
          if (picture && !picture.contains(event.relatedTarget))
            picture.classList.remove("has-pointer");
        },
        { signal: interactionController.signal },
      );
    }
    document.body.classList.toggle(
      "motion-ready",
      !motion.matches && "IntersectionObserver" in window,
    );
    if (!motion.matches && "IntersectionObserver" in window) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
        },
        { threshold: 0.08, rootMargin: "0px 0px -25px 0px" },
      );
      // Re-observe new DOM on every route; hidden content never depends on an animation finishing.
      observe(scope);
    }
    if ("IntersectionObserver" in window) {
      cityObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          const photos = Array.from(
              scope.querySelectorAll("[data-city-image]"),
            ),
            before = photos.find((p) => p.classList.contains("is-active")),
            next = photos.find(
              (p) => p.dataset.cityImage === visible.target.dataset.cityChapter,
            );
          if (!next || next === before) return;
          // The outgoing photograph stays underneath while the next one wipes over it.
          for (const photo of photos) {
            photo.classList.toggle("was-active", photo === before);
            photo.classList.toggle("is-active", photo === next);
          }
        },
        { rootMargin: "-20% 0px -35% 0px", threshold: [0, 0.25, 0.5] },
      );
      for (const chapter of scope.querySelectorAll("[data-city-chapter]"))
        cityObserver.observe(chapter);
    }
    const jumps = Array.from(
      scope.querySelectorAll(".section-nav button, .chapter-rail button"),
    );
    if (jumps.length && "IntersectionObserver" in window) {
      sectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            if (entry.isIntersecting)
              for (const button of jumps) {
                if (button.dataset.target === entry.target.id)
                  button.setAttribute("aria-current", "true");
                else button.removeAttribute("aria-current");
              }
        },
        { rootMargin: "-30% 0px -60% 0px" },
      );
      for (const button of jumps) {
        const section = document.getElementById(button.dataset.target);
        if (section) sectionObserver.observe(section);
      }
    }
    setGalleryMode(galleryMode);
    scrollFrame();
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(scrollFrame);
    },
    { passive: true },
  );
  motion.addEventListener("change", () => {
    const current = root;
    if (current) {
      for (const el of current.querySelectorAll(".hero-visual img"))
        el.style.transform = "";
      mount(current);
    }
  });
  function setGalleryMode(mode) {
    if (!["gallery", "notebook", "index"].includes(mode)) return;
    galleryMode = mode;
    const gallery = document.getElementById("cards");
    if (gallery) gallery.dataset.layout = galleryMode;
    for (const button of document.querySelectorAll('[data-act="gallery-view"]'))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.mode === galleryMode),
      );
  }
  function closeMenu() {
    document.getElementById("mainNav").classList.remove("is-open");
    document
      .getElementById("menuToggle")
      .setAttribute("aria-expanded", "false");
  }
  async function selectScene(button) {
    if (!root) return;
    const revision = ++sceneRevision,
      currentRoot = root;
    if (button.getAttribute("aria-pressed") === "true") return;
    const images = Array.from(
      currentRoot.querySelectorAll(".hero-scene-image"),
    );
    const outgoing = images.find((image) =>
      image.classList.contains("is-active"),
    );
    const incoming = images.find((image) => image !== outgoing);
    if (!incoming || !outgoing) return;
    incoming.src = "/" + button.dataset.file;
    incoming.alt = button.dataset.caption;
    try {
      await incoming.decode();
    } catch (_) {
      return;
    }
    if (
      revision !== sceneRevision ||
      root !== currentRoot ||
      !currentRoot.isConnected
    )
      return;
    outgoing.classList.remove("is-active");
    outgoing.setAttribute("aria-hidden", "true");
    incoming.classList.add("is-active");
    incoming.removeAttribute("aria-hidden");
    for (const option of currentRoot.querySelectorAll(
      '[data-act="hero-scene"]',
    ))
      option.setAttribute("aria-pressed", String(option === button));
    currentRoot.querySelector(".hero-caption").textContent =
      button.dataset.caption;
  }
  /* Pages cross-fade, and a chosen photograph grows into its place page. */
  let chosenPhoto = null;
  document.addEventListener(
    "click",
    (event) => {
      const card = event.target.closest(".heritage-piece, .place-card");
      chosenPhoto = card ? card.querySelector("img") : null;
    },
    true,
  );
  let drawn = false;
  async function swap(update) {
    // The first page has nothing to leave, and a transition would hold its first clicks.
    const first = !drawn;
    drawn = true;
    if (
      first ||
      motion.matches ||
      !document.startViewTransition ||
      document.hidden
    )
      return update();
    const from = chosenPhoto?.isConnected ? chosenPhoto : null;
    chosenPhoto = null;
    if (!from) return curtain(update);
    if (from) from.style.viewTransitionName = "place-photo";
    const transition = document.startViewTransition(() => {
      if (from) from.style.viewTransitionName = "";
      update();
      const to = document.querySelector(".site-hero > img");
      if (from && to) to.style.viewTransitionName = "place-photo";
    });
    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .then(() => {
        const photo = document.querySelector(".site-hero > img");
        if (photo) photo.style.viewTransitionName = "";
      });
    await transition.updateCallbackDone;
  }
  /* Page changes that do not grow from a photograph are covered by a wave of cross-stitches running across
   * the screen in the reading direction. The page changes under the cloth, then the stitches come undone in
   * the same direction. Drawn on one canvas, so a full screen of stitches stays light. */
  let loom = null;
  function stitchWave(cover) {
    return new Promise((done) => {
      const ctx = loom.getContext("2d"),
        ratio = Math.min(2, devicePixelRatio || 1),
        w = innerWidth,
        h = innerHeight,
        size = 34,
        cols = Math.ceil(w / size),
        rows = Math.ceil(h / size),
        span = cover ? 520 : 600,
        each = 260,
        rtl = language === "ar",
        begun = performance.now();
      loom.width = w * ratio;
      loom.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      (function frame(now) {
        const time = now - begun;
        ctx.clearRect(0, 0, w, h);
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const lead = (rtl ? cols - 1 - c : c) / cols,
              order = lead * 0.78 + (r / rows) * 0.14 + (((r * 73 + c * 151) % 17) / 17) * 0.08;
            let p = Math.max(0, Math.min(1, (time - order * (span - each)) / each));
            if (!cover) p = 1 - p;
            if (p <= 0) continue;
            const eased = 1 - Math.pow(1 - p, 3),
              s = size * eased + 1,
              x = c * size + (size - s) / 2,
              y = r * size + (size - s) / 2;
            ctx.fillStyle = "#f3ede2";
            ctx.fillRect(x, y, s, s);
            if (p > 0.5) {
              const k = size * 0.17,
                cx = c * size + size / 2,
                cy = r * size + size / 2;
              ctx.globalAlpha = (p - 0.5) * 2;
              ctx.strokeStyle = (r + c) % 4 === 0 ? "#34453c" : "#a3412a";
              ctx.lineWidth = 2;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(cx - k, cy - k);
              ctx.lineTo(cx + k, cy + k);
              ctx.moveTo(cx + k, cy - k);
              ctx.lineTo(cx - k, cy + k);
              ctx.stroke();
              ctx.globalAlpha = 1;
            }
          }
        if (time < span + 30) requestAnimationFrame(frame);
        else done();
      })(begun);
    });
  }
  async function curtain(update) {
    if (!loom) {
      loom = document.createElement("canvas");
      loom.className = "page-loom";
      loom.setAttribute("aria-hidden", "true");
      document.body.append(loom);
    }
    loom.classList.add("is-on");
    await stitchWave(true);
    update();
    stitchWave(false).then(() => loom.classList.remove("is-on"));
  }
  let toastTimer;
  function toast(message) {
    if (!message) return;
    const box = document.getElementById("toast");
    clearTimeout(toastTimer);
    box.textContent = message;
    box.classList.add("is-shown");
    toastTimer = setTimeout(() => box.classList.remove("is-shown"), 4200);
  }
  const locale = () => (({ar:"ar-PS",en:"en-GB",fr:"fr-FR",es:"es-ES",de:"de-DE"})[language]);
  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el)
      el.scrollIntoView({
        behavior: motion.matches ? "instant" : "smooth",
        block: "start",
      });
  }
  return {
    t,
    text,
    translate,
    chrome,
    toggleLanguage,
    home,
    gallery,
    mount,
    observe,
    cleanup,
    selectScene,
    setGalleryMode,
    closeMenu,
    scrollToSection,
    toast,
    swap,
    get language() {
      return language;
    },
    number: (value) =>
      Number(value).toLocaleString(({ar:"ar-PS",en:"en-GB",fr:"fr-FR",es:"es-ES",de:"de-DE"})[language], {
        maximumFractionDigits: 2,
      }),
    date: (value) =>
      new Date(value).toLocaleString(locale(), {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    day: (value) =>
      new Date(value).toLocaleDateString(locale(), {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    month: (value) =>
      new Date(value + "-01T00:00:00Z").toLocaleDateString(locale(), {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
    // PostgreSQL isodow: 1 is Monday. 2024-01-01 was a Monday.
    weekday: (value) =>
      new Date(Date.UTC(2024, 0, Number(value))).toLocaleDateString(locale(), {
        weekday: "long",
        timeZone: "UTC",
      }),
  };
})();
