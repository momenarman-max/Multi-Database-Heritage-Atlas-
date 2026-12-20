"use strict";
/* Presentation only. Catalogue records, identifiers and booking APIs stay in app.js. */
const UI = (() => {
  const locales = { ar: "ar-PS", en: "en-GB", fr: "fr-FR", es: "es-ES", de: "de-DE" };
  const locale = () => locales[language];
  let language = "ar",
    galleryMode = "gallery";
  try {
    const saved = localStorage.getItem("atlas-language");
    if (Object.hasOwn(locales, saved)) language = saved;
  } catch (_) {
    /* Storage is optional. */
  }
  // English copy is the fallback. Each row holds French, Spanish and German.
  const extra = {
    "Jerusalem": ["Jérusalem", "Jerusalén", "Jerusalem"],
    "Salma": ["Salma", "Salma", "Salma"],
    "Jasmine House": ["Maison du Jasmin", "Casa del Jazmín", "Jasminhaus"],
    "Dome of the Rock": ["Dôme du Rocher", "Cúpula de la Roca", "Felsendom"],
    "Old City of Jerusalem": ["Vieille ville de Jérusalem", "Ciudad Vieja de Jerusalén", "Altstadt von Jerusalem"],
    "Damascus Gate": ["Porte de Damas", "Puerta de Damasco", "Damaskustor"],
    "Palestine Archaeological Museum": ["Musée archéologique de Palestine", "Museo Arqueológico de Palestina", "Palästinensisches Archäologisches Museum"],
    "From the steps of Damascus Gate to the Old City markets, discover the tiles of the Dome of the Rock and the archaeology of Palestine at the Rockefeller Museum.": ["Des marches de la porte de Damas aux souks, découvrez les carreaux du Dôme du Rocher et les antiquités du musée Rockefeller.", "Desde los escalones de la Puerta de Damasco hasta los mercados, descubre los azulejos de la Cúpula de la Roca y las antigüedades del Museo Rockefeller.", "Von den Stufen des Damaskustors bis zu den Märkten der Altstadt erwarten Sie die Fliesen des Felsendoms und die Funde im Rockefeller-Museum."],
    "A golden dome crowns an octagonal building in the Al-Aqsa compound. Blue tiles and inscriptions frame its windows.": ["Un dôme doré couronne un octogone sur l’esplanade d’Al-Aqsa. Des carreaux bleus et des inscriptions encadrent les fenêtres.", "Una cúpula dorada corona un edificio octogonal en la explanada de Al-Aqsa. Azulejos azules e inscripciones rodean las ventanas.", "Eine goldene Kuppel krönt den achteckigen Bau auf dem Gelände der Al-Aqsa-Moschee. Blaue Fliesen und Inschriften rahmen die Fenster ein."],
    "Behind Jerusalem’s walls, stone lanes lead to covered markets. In the spice market, the scent of spices and coffee mingles with vendors’ calls.": ["Dans les ruelles de Jérusalem, les marchés couverts résonnent des appels des marchands, entre parfums de café et d’épices.", "Dentro de las murallas de Jerusalén, los callejones llevan a mercados cubiertos donde huele a especias y café y se oyen los vendedores.", "Hinter Jerusalems Mauern führen Gassen zu überdachten Märkten. Auf dem Gewürzmarkt mischen sich Kaffeeduft und die Rufe der Händler."],
    "Stone steps lead to Damascus Gate in the northern wall of Jerusalem. Between two towers, a passage branches into the Old City markets.": ["Des marches en pierre mènent à la porte de Damas au nord de Jérusalem. Entre ses tours, un passage mène aux marchés.", "Escalones de piedra llevan a la Puerta de Damasco en la muralla norte de Jerusalén. Entre dos torres se abren caminos hacia los mercados.", "Steinstufen führen zum Damaskustor in Jerusalems Nordmauer. Zwischen den Türmen verzweigen sich die Wege zu den Märkten."],
    "The Palestine Archaeological Museum, also known as the Rockefeller Museum, holds artefacts from different eras of Palestinian history. Stone arcades surround a courtyard pool.": ["Le musée archéologique de Palestine, ou musée Rockefeller, présente des objets de différentes époques. Des arcades entourent le bassin de la cour.", "El Museo Arqueológico de Palestina, también llamado Museo Rockefeller, reúne piezas de distintas épocas. Arcadas de piedra rodean el estanque del patio.", "Das Palästinensische Archäologische Museum, auch Rockefeller-Museum genannt, zeigt Funde aus verschiedenen Epochen. Arkaden umgeben das Wasserbecken im Hof."],
    "View the dome from the courtyard.": ["Admirez le dôme depuis la cour.", "Observa la cúpula desde el patio.", "Betrachten Sie die Kuppel vom Hof aus."],
    "Trace the eight sides of the building.": ["Suivez les huit côtés de l’édifice.", "Recorre los ocho lados del edificio.", "Folgen Sie den acht Seiten des Baus."],
    "Notice the blue patterns around the windows.": ["Observez les motifs bleus autour des fenêtres.", "Observa los adornos azules de las ventanas.", "Beachten Sie die blauen Muster um die Fenster."],
    "Start at the market entrance.": ["Commencez à l’entrée du marché.", "Empieza en la entrada del mercado.", "Beginnen Sie am Markteingang."],
    "Look at the arches above the shops.": ["Observez les arcs au-dessus des boutiques.", "Mira los arcos sobre las tiendas.", "Betrachten Sie die Bögen über den Läden."],
    "Discover the spice trade.": ["Découvrez le commerce des épices.", "Conoce el comercio de especias.", "Entdecken Sie den Gewürzhandel."],
    "View the gate from the top of the steps.": ["Regardez la porte depuis le haut des marches.", "Mira la puerta desde arriba de la escalera.", "Betrachten Sie das Tor von der obersten Stufe."],
    "Compare the two towers flanking the gate.": ["Comparez les tours de chaque côté.", "Compara las dos torres de la entrada.", "Vergleichen Sie die beiden Türme am Eingang."],
    "Follow the paths to the markets.": ["Suivez les chemins vers les marchés.", "Sigue los caminos hacia los mercados.", "Folgen Sie den Wegen zu den Märkten."],
    "Study the stone façade of the museum.": ["Observez la façade en pierre du musée.", "Observa la fachada de piedra del museo.", "Betrachten Sie die Steinfassade des Museums."],
    "Follow the arcades around the pool.": ["Suivez les arcades autour du bassin.", "Recorre las arcadas del estanque.", "Folgen Sie den Arkaden um das Becken."],
    "Compare artefacts from different periods.": ["Comparez les objets de différentes époques.", "Compara piezas de distintas épocas.", "Vergleichen Sie Funde verschiedener Epochen."],
    "Dome of the Rock · Jerusalem": ["Dôme du Rocher · Jérusalem", "Cúpula de la Roca · Jerusalén", "Felsendom · Jerusalem"],
    "Dome of the Rock with Salma": ["Dôme du Rocher avec Salma", "Cúpula de la Roca con Salma", "Felsendom mit Salma"],
    "Old City of Jerusalem · Jerusalem": ["Vieille ville de Jérusalem · Jérusalem", "Ciudad Vieja de Jerusalén · Jerusalén", "Altstadt von Jerusalem · Jerusalem"],
    "Old City of Jerusalem with Salma": ["Vieille ville de Jérusalem avec Salma", "Ciudad Vieja de Jerusalén con Salma", "Altstadt von Jerusalem mit Salma"],
    "Damascus Gate · Jerusalem": ["Porte de Damas · Jérusalem", "Puerta de Damasco · Jerusalén", "Damaskustor · Jerusalem"],
    "Damascus Gate with Salma": ["Porte de Damas avec Salma", "Puerta de Damasco con Salma", "Damaskustor mit Salma"],
    "Palestine Archaeological Museum · Jerusalem": ["Musée archéologique de Palestine · Jérusalem", "Museo Arqueológico de Palestina · Jerusalén", "Palästinensisches Archäologisches Museum · Jerusalem"],
    "Palestine Archaeological Museum with Salma": ["Musée archéologique de Palestine avec Salma", "Museo Arqueológico de Palestina con Salma", "Palästinensisches Archäologisches Museum mit Salma"],
    "Check the request details.": ["Vérifiez les informations saisies.", "Revisa los datos de la solicitud.", "Prüfen Sie Ihre Eingaben."],
    "Could not create an account with this email.": ["Impossible de créer un compte avec cet e-mail.", "No se pudo crear una cuenta con este correo.", "Konto konnte mit dieser E-Mail nicht erstellt werden."],
    "Please sign in first.": ["Connectez-vous d’abord.", "Inicia sesión primero.", "Bitte zuerst anmelden."],
    "The service is unavailable.": ["Service indisponible.", "Servicio no disponible.", "Dienst nicht verfügbar."],
    " leads with ": [" arrive en tête avec ", " encabeza la lista con ", " führt mit "],
    " of ": [" sur ", " de ", " von "],
    "Activity peaked in ": ["Pic d’activité en ", "Actividad máxima en ", "Höchste Aktivität im Monat "],
    "% of reviews gave four stars or more.": [" % des avis donnent au moins quatre étoiles.", " % de las reseñas otorgaron al menos cuatro estrellas.", " % der Bewertungen vergaben mindestens vier Sterne."],
    "Assembled from the databases": ["Données des bases", "Datos de las bases", "Aus Datenbanken geladen"],
    "Served from memory": ["Depuis le cache", "Desde la caché", "Aus dem Cache"],
    "Without the cache": ["Sans cache", "Sin caché", "Ohne Cache"],
    "The page was not cached. It was assembled from three databases and kept in Redis for 90 seconds.": ["Page assemblée depuis trois bases et enregistrée 90 secondes dans Redis.", "Página creada a partir de tres bases y guardada 90 segundos en Redis.", "Seite aus drei Datenbanken erstellt und 90 Sekunden in Redis gespeichert."],
    "A stored copy came from Redis; the other databases were not queried.": ["Redis a fourni la copie sans interroger les autres bases.", "Redis devolvió la copia sin consultar las demás bases.", "Redis lieferte die Kopie ohne weitere Datenbankabfragen."],
    "Redis did not keep this copy. The full data still arrived from the three databases.": ["Copie non conservée. Les trois bases ont renvoyé les données.", "Redis no guardó la copia. Las tres bases devolvieron los datos.", "Redis speicherte keine Kopie. Alle Daten kamen aus den drei Datenbanken."],
    "Heritage Atlas": ["Atlas du patrimoine","Atlas del patrimonio","Kulturerbe-Atlas"],
    "Palestine Heritage Atlas": ["Atlas du patrimoine palestinien","Atlas del patrimonio palestino","Palästinensischer Kulturerbe-Atlas"],
    "PALESTINE, AS IT IS LIVED": ["LA PALESTINE VÉCUE","PALESTINA, TAL COMO SE VIVE","PALÄSTINA, WIE ES GELEBT WIRD"],
    "Discover places": ["Découvrir les lieux","Descubrir lugares","Orte entdecken"],
    "Tours & stays": ["Visites et séjours","Visitas y estancias","Touren & Unterkünfte"],
    "Plan a visit": ["Planifier la visite","Planear visita","Besuch planen"],
    "My bookings": ["Mes réservations","Mis reservas","Meine Buchungen"],
    "Tourism insights": ["Statistiques touristiques","Estadísticas turísticas","Tourismus in Zahlen"],
    "Visitor sign in": ["Connexion","Acceder","Anmelden"],
    "My account": ["Mon compte","Mi cuenta","Mein Konto"],
    "Menu": ["Menu","Menú","Menü"],
    "Close": ["Fermer","Cerrar","Schließen"],
    "Main navigation": ["Navigation principale","Navegación principal","Hauptnavigation"],
    "Skip to content": ["Aller au contenu","Ir al contenido","Zum Inhalt springen"],
    "Name": ["Nom","Nombre","Name"],
    "Email address": ["Adresse e-mail","Correo electrónico","E-Mail-Adresse"],
    "Password": ["Mot de passe","Contraseña","Passwort"],
    "Sign in": ["Se connecter","Iniciar sesión","Anmelden"],
    "Create a visitor account": ["Créer un compte visiteur","Crear una cuenta de visitante","Besucherkonto erstellen"],
    "Your interests": ["Vos intérêts","Tus intereses","Ihre Interessen"],
    "Search": ["Rechercher","Buscar","Suchen"],
    "Book now": ["Réserver","Reservar","Jetzt buchen"],
    "Requested": ["Demandée","Solicitada","Angefragt"],
    "Confirmed": ["Confirmée","Confirmada","Bestätigt"],
    "Completed": ["Terminée","Completada","Abgeschlossen"],
    "Cancelled": ["Annulée","Cancelada","Storniert"],
    "Hebron": ["Hébron","Hebrón","Hebron"],
    "Bethlehem": ["Bethléem","Belén","Bethlehem"],
    "Nablus": ["Naplouse","Nablus","Nablus"],
    "Discover its places": ["Découvrir ses lieux","Descubrir sus lugares","Seine Orte entdecken"],
    "No data yet.": ["Aucune donnée pour le moment.","Todavía no hay datos.","Noch keine Daten."],
    "Your languages": ["Vos langues","Tus idiomas","Ihre Sprachen"],
    "Language": ["Langue","Idioma","Sprache"],
    "Scenes from Palestine": ["Scènes de Palestine","Escenas de Palestina","Bilder aus Palästina"],
    "A WINDOW INTO THE PLACE": ["REGARDS SUR LA VILLE","VENTANAS A LA CIUDAD","EIN BLICK IN DIE STADT"],
    "View a scene from ": ["Voir une scène de ","Ver una escena de ","Bild aus "],
    "Where does your story begin?": ["Où commence votre histoire ?","¿Dónde empieza tu historia?","Wo beginnt Ihre Geschichte?"],
    "Explore by interest": ["Explorer par thème","Explorar por tema","Nach Thema entdecken"],
    "Place": ["Lieu","Lugar","Ort"],
    "People": ["Gens","Gente","Menschen"],
    "Al Aqaba Quarter in Hebron": ["Quartier Al Aqaba à Hébron","Barrio de Al Aqaba en Hebrón","Viertel Al Aqaba in Hebron"],
    "A place.<br>A thousand<br><em>stories.</em>": ["Un lieu.<br>Mille<br><em>histoires.</em>","Un lugar.<br>Mil<br><em>historias.</em>","Ein Ort.<br>Tausend<br><em>Geschichten.</em>"],
    "Walk its old streets. Meet the people who keep its crafts alive. Discover the living heritage of Palestine, at your own pace.": ["Parcourez les ruelles et rencontrez les artisans qui perpétuent les traditions. Découvrez le patrimoine vivant de la Palestine à votre rythme.","Recorre sus calles antiguas y conoce a quienes mantienen vivos sus oficios. Descubre el patrimonio vivo de Palestina a tu ritmo.","Schlendern Sie durch alte Gassen und begegnen Sie den Menschen, die ihr Handwerk pflegen. Entdecken Sie Palästinas Kulturerbe in Ihrem eigenen Tempo."],
    "Explore Palestine": ["Explorer la Palestine","Explorar Palestina","Palästina entdecken"],
    "Al Aqaba Quarter · Hebron, Palestine": ["Quartier Al Aqaba · Hébron, Palestine","Barrio de Al Aqaba · Hebrón, Palestina","Viertel Al Aqaba · Hebron, Palästina"],
    "There is more to the story": ["La suite de l’histoire","La historia continúa","Die Geschichte geht weiter"],
    "Page chapters": ["Chapitres","Capítulos","Kapitel"],
    "THE LIVING HERITAGE": ["LE PATRIMOINE VIVANT","PATRIMONIO VIVO","LEBENDIGES KULTURERBE"],
    "Not just places.<br><em>Ways of life.</em>": ["Des lieux.<br><em>Des modes de vie.</em>","Lugares.<br><em>Formas de vivir.</em>","Orte und<br><em>Lebensweisen.</em>"],
    "In the old streets, every doorway holds a story. In hand-worked glass and the details of stone, heritage remains part of everyday life.": ["Dans les ruelles, chaque porte cache une histoire. Le verre façonné à la main et la pierre travaillée témoignent d’un patrimoine toujours vivant.","En las calles antiguas, cada puerta guarda una historia. El vidrio artesanal y los detalles de la piedra forman parte de la vida cotidiana.","In den alten Gassen verbirgt sich hinter jeder Tür eine Geschichte. In mundgeblasenem Glas und behauenem Stein lebt das Erbe im Alltag weiter."],
    "This atlas is an invitation to look closer: at a place, the people who know it, and the experiences that stay with you.": ["Cet atlas vous invite à découvrir un lieu, les gens qui le connaissent et les expériences qui vous marqueront.","Este atlas te invita a conocer cada lugar, a su gente y las experiencias que recordarás.","Lernen Sie mit diesem Atlas Orte und Menschen kennen und sammeln Sie bleibende Erinnerungen."],
    "The craft of the city: Hebron glass": ["Artisanat local : le verre d’Hébron","Artesanía local del vidrio de Hebrón","Glaskunst aus Hebron"],
    "Stories, set in stone.": ["Histoires gravées dans la pierre.","Historias grabadas en piedra.","Geschichten in Stein."],
    "Traces.": ["Traces.","Huellas.","Spuren."],
    "About the atlas": ["À propos de l’atlas","Sobre el atlas","Über den Atlas"],
    "LOOK A LITTLE CLOSER": ["AU FIL DES DÉTAILS","MIRA DE CERCA","GENAUER HINSEHEN"],
    "Every place,<br><em>a story.</em>": ["Chaque lieu,<br><em>une histoire.</em>","Cada lugar,<br><em>una historia.</em>","Jeder Ort<br><em>erzählt.</em>"],
    "Markets, lanes and archaeology. Find your place, meet its guides and discover what is nearby.": ["Marchés, ruelles et vestiges. Choisissez un lieu et découvrez ses guides et ses environs.","Mercados, callejuelas y restos arqueológicos. Elige un lugar, conoce a sus guías y descubre los alrededores.","Märkte, Gassen und Ausgrabungen. Finden Sie einen Ort und entdecken Sie seine Umgebung mit lokalen Guides."],
    "Find a place": ["Chercher un lieu","Buscar un lugar","Ort suchen"],
    "A place, a craft, a story…": ["Un lieu, un métier, une histoire…","Un lugar, un oficio, una historia…","Ort, Handwerk, Geschichte…"],
    "Search method": ["Mode de recherche","Método de búsqueda","Suchmethode"],
    "Name or spelling": ["Nom ou orthographe","Nombre u ortografía","Name oder Schreibweise"],
    "Meaning of the description": ["Sens de la description","Sentido de la descripción","Inhalt der Beschreibung"],
    "City": ["Ville","Ciudad","Stadt"],
    "All cities": ["Toutes les villes","Todas las ciudades","Alle Städte"],
    "Your interest": ["Thème","Interés","Interesse"],
    "All interests": ["Tous les thèmes","Todos los intereses","Alle Interessen"],
    "Browse places as": ["Mode d’affichage","Vista de lugares","Ansicht"],
    "Photo gallery": ["Galerie photo","Galería de fotos","Fotogalerie"],
    "Field notes": ["Carnet de terrain","Notas de campo","Notizbuch"],
    "Index": ["Index","Índice","Verzeichnis"],
    "TAKE THE LONG WAY": ["PRENEZ VOTRE TEMPS","SIN PRISA","MIT ZEIT ENTDECKEN"],
    "Four cities.<br><em>Many worlds.</em>": ["Quatre villes.<br><em>Mille univers.</em>","Cuatro ciudades.<br><em>Mil mundos.</em>","Vier Städte.<br><em>Viele Welten.</em>"],
    "A different rhythm in every city. Follow your curiosity from one street to the next.": ["Chaque ville a son rythme. Laissez votre curiosité vous guider de rue en rue.","Cada ciudad tiene su ritmo. Sigue tu curiosidad de calle en calle.","Jede Stadt hat ihren eigenen Rhythmus. Folgen Sie Ihrer Neugier von Straße zu Straße."],
    "A LOCAL PERSPECTIVE": ["REGARDS D’HABITANTS","UNA MIRADA LOCAL","AUS LOKALER SICHT"],
    "Walk its stories.<br><em>Stay a little longer.</em>": ["Au fil des rues.<br><em>Prolongez le séjour.</em>","Recorre sus calles.<br><em>Quédate un poco más.</em>","Zu Fuß erleben.<br><em>Länger bleiben.</em>"],
    "Guided walks and guesthouses near your route. Choose from the experiences listed in the atlas.": ["Visites guidées et maisons d’hôtes sur votre parcours. Choisissez votre expérience dans l’atlas.","Visitas guiadas y alojamientos cerca de tu ruta. Elige una experiencia del atlas.","Geführte Rundgänge und Pensionen in der Nähe Ihrer Route. Wählen Sie aus den Angeboten des Atlas."],
    "WITH THE": ["AVEC LES","CON LA","MIT DEN"],
    "LOCALS": ["HABITANTS","GENTE LOCAL","MENSCHEN VOR ORT"],
    "Experience type": ["Type d’expérience","Tipo de experiencia","Art des Angebots"],
    "Guided walks": ["Visites guidées","Visitas guiadas","Führungen"],
    "Guesthouses": ["Maisons d’hôtes","Alojamientos","Pensionen"],
    "Tours, guides and guesthouses in this prototype are educational demonstration records.": ["Les visites, les guides et les hébergements sont des exemples pédagogiques.","Los recorridos, guías y alojamientos son ejemplos educativos.","Touren, Guides und Pensionen sind Beispieldaten für den Unterricht."],
    "MAKE ROOM FOR DISCOVERY": ["PLACE À LA DÉCOUVERTE","ABRE PASO A LA AVENTURA","RAUM FÜR ENTDECKUNGEN"],
    "Some stories<br>are better <em>walked.</em>": ["Tout commence<br>par <em>un pas.</em>","Hay historias<br>que se viven <em>a pie.</em>","Jede Reise<br>beginnt <em>zu Fuß.</em>"],
    "A new place. A different perspective. A story to take with you.": ["Un lieu nouveau, un autre regard, une histoire à raconter.","Un lugar nuevo, otra mirada y una historia que contar.","Ein neuer Ort. Eine andere Perspektive. Eine Geschichte zum Mitnehmen."],
    "Find your next story": ["Trouver votre prochaine histoire","Encuentra tu próxima historia","Neue Geschichten finden"],
    "Explore": ["Explorer","Explorar","Entdecken"],
    "Palestine": ["Palestine","Palestina","Palästina"],
    "Open the story": ["Lire l’histoire","Leer la historia","Geschichte lesen"],
    "No matching places. Try another city or interest.": ["Aucun résultat. Essayez une autre ville ou un autre thème.","Sin resultados. Prueba otra ciudad u otro interés.","Keine Treffer. Versuchen Sie eine andere Stadt oder ein anderes Thema."],
    "Show every place": ["Voir tous les lieux","Ver todos los lugares","Alle Orte anzeigen"],
    " · My account": [" · Mon compte"," · Mi cuenta"," · Mein Konto"],
    " out of 5 stars": [" sur 5 étoiles"," de 5 estrellas"," von 5 Sternen"],
    "One account to request, follow and review your visits.": ["Un compte pour réserver, suivre et évaluer vos visites.","Una cuenta para reservar, consultar y valorar tus visitas.","Ein Konto zum Buchen, Verwalten und Bewerten Ihrer Besuche."],
    "Pick up your visits where you left off.": ["Retrouvez vos visites.","Retoma tus visitas.","Hier finden Sie Ihre Besuche."],
    "Show": ["Afficher","Mostrar","Anzeigen"],
    "At least 8 characters.": ["8 caractères minimum.","Al menos 8 caracteres.","Mindestens 8 Zeichen."],
    "Accounts are briefly unavailable": ["Comptes momentanément indisponibles","Cuentas temporalmente no disponibles","Konten vorübergehend nicht verfügbar"],
    "The session service is not responding. You can keep exploring; sign-in and booking return with it.": ["Le service de connexion est indisponible. Vous pouvez continuer à explorer.","El servicio de acceso no responde. Puedes seguir explorando.","Der Anmeldedienst antwortet nicht. Sie können weiter stöbern."],
    "Try again": ["Réessayer","Reintentar","Erneut versuchen"],
    "You can keep exploring. Sign-in and booking are paused until the session service returns.": ["Continuez à explorer. Connexion et réservation sont temporairement suspendues.","Puedes seguir explorando. El acceso y las reservas están en pausa.","Sie können weiter stöbern. Anmeldung und Buchung sind vorübergehend nicht verfügbar."],
    "A two-stop discovery walk": ["Une balade en deux étapes","Un paseo de dos paradas","Rundgang mit zwei Stationen"],
    "Start with the closest match to your search, then visit a related place in the same city.": ["Commencez par le meilleur résultat, puis découvrez un lieu lié dans la même ville.","Empieza por el mejor resultado y visita otro lugar relacionado en la misma ciudad.","Beginnen Sie mit dem besten Treffer und besuchen Sie einen passenden Ort in derselben Stadt."],
    "Searching…": ["Recherche…","Buscando…","Suche läuft…"],
    "Search could not load. Edit your query or select a suggestion to retry.": ["Recherche indisponible. Modifiez votre recherche ou choisissez une suggestion pour réessayer.","No se pudo cargar la búsqueda. Cambia la consulta o elige una sugerencia para volver a intentarlo.","Suche fehlgeschlagen. Ändern Sie Ihre Suche oder wählen Sie einen Vorschlag, um es erneut zu versuchen."],
    "No matching places": ["Aucun lieu trouvé","No hay coincidencias","Keine passenden Orte"],
    " from ": [" dès "," desde "," ab "],
    "Stay nearby": ["Hébergement à proximité","Alojamiento cercano","Unterkunft in der Nähe"],
    ", remove": [", retirer",", quitar",", entfernen"],
    "Clear all": ["Tout effacer","Borrar todo","Alle löschen"],
    "Where did the place data come from?": ["D’où viennent ces données ?","¿De dónde vienen los datos?","Woher stammen die Daten?"],
    "This hosted demo reads the place and its offers from the catalog and follows its links to nearby sites and guides. D1 supplies visit counts and the five highest-rated reviews. In the local course project, MongoDB, Neo4j and PostgreSQL serve those queries, and Redis caches the page for 90 seconds.": ["Cette démo en ligne utilise le catalogue pour les lieux, les offres et les liens vers les guides et les sites voisins. D1 fournit les visites et les cinq meilleurs avis. En local, MongoDB, Neo4j et PostgreSQL traitent ces requêtes et Redis conserve la page 90 secondes.","Esta demo usa el catálogo para los lugares, ofertas y enlaces a sitios cercanos y guías. D1 aporta las visitas y las cinco mejores reseñas. En local, MongoDB, Neo4j y PostgreSQL atienden las consultas y Redis guarda la página durante 90 segundos.","Die Online-Demo lädt Orte, Angebote und Verknüpfungen zu Guides und Nachbarorten aus dem Katalog. D1 liefert Besuchszahlen und die fünf besten Bewertungen. Lokal übernehmen MongoDB, Neo4j und PostgreSQL die Abfragen. Redis speichert die Seite für 90 Sekunden."],
    "How this page reached you": ["Le parcours de cette page","Cómo llegó esta página","Wie diese Seite entsteht"],
    "Four databases, each with its own role. Read it again to see the cache at work.": ["Quatre bases de données. Rechargez la page pour voir le cache en action.","Cuatro bases de datos. Recarga para ver la caché en acción.","Vier Datenbanken. Laden Sie die Seite erneut, um den Cache zu testen."],
    "Read the page again": ["Relire la page","Volver a cargar","Seite neu laden"],
    "Read times in this visit": ["Temps de lecture de cette visite","Tiempos de lectura de esta visita","Lesezeiten dieses Besuchs"],
    "Read ": ["Lecture ","Lectura ","Abruf "],
    "Place profile and offers": ["Lieu et offres","Lugar y ofertas","Ort und Angebote"],
    "Proximity and guide coverage": ["Proximité et guides disponibles","Proximidad y guías disponibles","Umgebung und Guides"],
    "Visits and reviews": ["Visites et avis","Visitas y reseñas","Besuche und Bewertungen"],
    "A short-lived copy of the page": ["Copie temporaire de la page","Copia temporal de la página","Temporäre Seitenkopie"],
    "Kept for 90 seconds": ["Conservée 90 secondes","Se guarda 90 segundos","Für 90 Sekunden gespeichert"],
    "Timed in your browser, from request to response.": ["Mesuré dans votre navigateur, de la requête à la réponse.","Medido en el navegador, desde la solicitud hasta la respuesta.","Im Browser von der Anfrage bis zur Antwort gemessen."],
    "Breadcrumb": ["Fil d’Ariane","Ruta de navegación","Brotkrumenpfad"],
    "Page sections": ["Sections","Secciones","Abschnitte"],
    "About": ["Présentation","Información","Überblick"],
    "The walk": ["Parcours","Recorrido","Rundgang"],
    "Tours": ["Visites","Visitas","Touren"],
    "Stays": ["Séjours","Estancias","Unterkünfte"],
    "Reviews": ["Avis","Reseñas","Bewertungen"],
    "Data journey": ["Données","Datos","Daten"],
    "Historic café · Al-Qazzazin Square": ["Café historique · Place Al-Qazzazin","Café histórico · Plaza Al-Qazzazin","Historisches Café · Al-Qazzazin-Platz"],
    "Badran Coffeehouse": ["Café Badran","Café Badran","Kaffeehaus Badran"],
    "A coffee stop on the Old City's Qasaba Market walk. People from Hebron have long gathered here over coffee to exchange news from the market.": ["Une pause au marché de la Qasaba. Depuis longtemps, les habitants d’Hébron y échangent les nouvelles du marché autour d’un café.","Una parada en el mercado de la Qasaba. Los habitantes de Hebrón se reúnen aquí para compartir noticias del mercado con un café.","Ein Halt am Qasaba-Markt. Hier tauschen sich die Menschen aus Hebron seit Langem bei Kaffee über Neuigkeiten vom Markt aus."],
    "Hebron Old City walking guide": ["Guide de la vieille ville d’Hébron","Guía del casco antiguo de Hebrón","Stadtführer für die Altstadt von Hebron"],
    "Average from completed visits": ["Moyenne des visites terminées","Promedio de visitas completadas","Durchschnitt abgeschlossener Besuche"],
    "Tours from": ["Visites dès","Visitas desde","Touren ab"],
    "Opening times": ["Horaires","Horarios","Öffnungszeiten"],
    "Choose your tour": ["Choisir une visite","Elegir una visita","Tour wählen"],
    "You can cancel from your bookings before the visit is completed.": ["Annulez depuis vos réservations avant la fin de la visite.","Puedes cancelar desde tus reservas antes de finalizar la visita.","Sie können vor Abschluss des Besuchs unter „Meine Buchungen“ stornieren."],
    "This booking was cancelled. It counts no visit or review.": ["Réservation annulée. Aucune visite ni aucun avis comptabilisé.","Reserva cancelada. No cuenta como visita ni reseña.","Buchung storniert. Besuch und Bewertung werden nicht gezählt."],
    "Booking progress": ["Étapes de réservation","Estado de la reserva","Buchungsverlauf"],
    "Request": ["Demande","Solicitud","Anfrage"],
    "Confirmation": ["Confirmation","Confirmación","Bestätigung"],
    "Visit": ["Visite","Visita","Besuch"],
    "Review": ["Avis","Reseña","Bewertung"],
    "Filter bookings": ["Filtrer les réservations","Filtrar reservas","Buchungen filtern"],
    "All": ["Toutes","Todas","Alle"],
    "Your first story awaits.": ["Votre première histoire vous attend.","Tu primera historia te espera.","Ihre erste Geschichte wartet."],
    "Explore places": ["Explorer les lieux","Explorar lugares","Orte entdecken"],
    "You may also like": ["À découvrir aussi","También te puede gustar","Das könnte Ihnen gefallen"],
    "Places visited by people who share your interests, still new to you.": ["Des lieux encore inconnus de vous, visités par des personnes qui partagent vos intérêts.","Lugares que aún no conoces y que visitaron personas con tus intereses.","Neue Orte für Sie, die Menschen mit ähnlichen Interessen besucht haben."],
    "Visits by month": ["Visites par mois","Visitas por mes","Besuche pro Monat"],
    "Completed visits per month": ["Visites terminées par mois","Visitas completadas por mes","Abgeschlossene Besuche pro Monat"],
    "Show the figures by place": ["Chiffres par lieu","Ver cifras por lugar","Zahlen nach Ort"],
    "Month": ["Mois","Mes","Monat"],
    "Visits": ["Visites","Visitas","Besuche"],
    "Average rating": ["Note moyenne","Valoración media","Durchschnittsnote"],
    "Days from booking to visit": ["Jours entre réservation et visite","Días entre reserva y visita","Tage von Buchung bis Besuch"],
    "gave four or five stars": ["ont donné quatre ou cinq étoiles","dieron cuatro o cinco estrellas","vergaben vier oder fünf Sterne"],
    "from the visit ledger": ["selon le registre des visites","según el registro de visitas","laut Besuchsregister"],
    "from completed bookings": ["sur les réservations terminées","de reservas completadas","aus abgeschlossenen Buchungen"],
    "Top place": ["Lieu le plus visité","Lugar más visitado","Beliebtester Ort"],
    "Busiest days": ["Jours de pointe","Días de mayor afluencia","Besucherstärkste Tage"],
    "Your visits, in one place.": ["Toutes vos visites au même endroit.","Todas tus visitas en un solo lugar.","Alle Besuche auf einen Blick."],
    "The session service is not responding. Your bookings are stored and will return with it.": ["Service indisponible. Vos réservations sont enregistrées et réapparaîtront à son retour.","El servicio no responde. Tus reservas se guardaron y volverán a aparecer.","Dienst nicht verfügbar. Ihre Buchungen bleiben gespeichert und erscheinen wieder, sobald der Dienst zurück ist."],
    "Plan your visit": ["Planifier votre visite","Planifica tu visita","Besuch planen"],
    "Compare places": ["Comparer les lieux","Comparar lugares","Orte vergleichen"],
    "Back to the story, soon.": ["La suite, bientôt.","La historia continuará.","Bald geht es weiter."],
    "Not set": ["Non défini","Sin definir","Nicht festgelegt"],
    "Arabic": ["Arabe","Árabe","Arabisch"],
    "English": ["Anglais","Inglés","Englisch"],
    "Hide": ["Masquer","Ocultar","Ausblenden"],
    "Cancelling cannot be undone. You would need a new booking if you change your mind.": ["L’annulation est définitive. Vous devrez réserver à nouveau si vous changez d’avis.","La cancelación es definitiva. Si cambias de opinión, tendrás que volver a reservar.","Die Stornierung ist endgültig. Wenn Sie es sich anders überlegen, müssen Sie erneut buchen."],
    "Yes, cancel it": ["Oui, annuler","Sí, cancelar","Ja, stornieren"],
    "Keep my booking": ["Garder ma réservation","Mantener mi reserva","Buchung behalten"],
    " of 5": [" sur 5"," de 5"," von 5"],
    "The session service is still down.": ["Service toujours indisponible.","El servicio sigue sin responder.","Dienst weiterhin nicht verfügbar."],
    "The session service is back.": ["Service de nouveau disponible.","Se ha restablecido el servicio.","Dienst wieder verfügbar."],
    "Booking confirmed.": ["Réservation confirmée.","Reserva confirmada.","Buchung bestätigt."],
    "Visit recorded and your passport stamped. Tell us about it.": ["Visite enregistrée et passeport tamponné. Donnez votre avis.","Visita registrada y pasaporte sellado. Cuéntanos tu experiencia.","Besuch erfasst und Pass gestempelt. Bewerten Sie Ihren Besuch."],
    "Booking cancelled.": ["Réservation annulée.","Reserva cancelada.","Buchung storniert."],
    "Welcome.": ["Bienvenue.","Te damos la bienvenida.","Willkommen."],
    "Booking requested.": ["Demande envoyée.","Reserva solicitada.","Buchung angefragt."],
    "Review saved. Thank you.": ["Avis enregistré. Merci !","Reseña guardada. ¡Gracias!","Bewertung gespeichert. Vielen Dank!"],
    "Atlas index": ["Index de l’atlas","Índice del atlas","Atlasverzeichnis"],
    "Visitor tools": ["Outils de visite","Herramientas de visita","Besucherservice"],
    "On your route": ["Sur votre parcours","En tu ruta","Auf Ihrer Route"],
    "Add to route": ["Ajouter au parcours","Añadir a la ruta","Zur Route hinzufügen"],
    "Start point": ["Départ","Punto de partida","Startpunkt"],
    "End point": ["Arrivée","Punto de llegada","Ziel"],
    "Landmark or entrance": ["Repère ou entrée","Referencia o entrada","Orientierungspunkt oder Eingang"],
    "View route on Google Maps": ["Voir le parcours sur Google Maps","Ver ruta en Google Maps","Route in Google Maps ansehen"],
    "Walk in progress": ["Balade en cours","Paseo en curso","Rundgang läuft"],
    "Walk completed": ["Balade terminée","Paseo completado","Rundgang abgeschlossen"],
    "Start walk": ["Commencer la balade","Iniciar paseo","Rundgang starten"],
    "Finish walk": ["Terminer la balade","Terminar paseo","Rundgang beenden"],
    "Reset walk": ["Recommencer","Reiniciar paseo","Zurücksetzen"],
    "Track your walk": ["Suivre la balade","Seguir el paseo","Rundgang verfolgen"],
    "Enter two different landmarks at this place for walking directions.": ["Indiquez deux repères différents ici pour obtenir l’itinéraire à pied.","Indica dos puntos distintos de este lugar para ver la ruta a pie.","Geben Sie zwei verschiedene Punkte an diesem Ort für den Fußweg ein."],
    "Travel to ": ["Trajet vers ","Trayecto a ","Weg nach "],
    "Tour": ["Visite","Visita","Tour"],
    "Visit without a guide": ["Visite libre","Visita sin guía","Ohne Führung"],
    "With ": ["Avec ","Con ","Mit "],
    "No tours listed here.": ["Aucune visite proposée.","No hay visitas disponibles.","Keine Touren verfügbar."],
    "Move earlier": ["Avancer","Adelantar","Früher"],
    "Move later": ["Reculer","Retrasar","Später"],
    "Remove stop": ["Retirer l’étape","Quitar parada","Station entfernen"],
    "Choose places and arrange them on one route sheet. The sheet stays in your browser and makes no booking.": ["Choisissez les lieux et organisez votre parcours. Il reste dans ce navigateur et ne crée aucune réservation.","Elige lugares y ordénalos en tu itinerario. Se guarda en este navegador y no genera reservas.","Wählen Sie Orte und erstellen Sie Ihre Route. Der Plan bleibt in diesem Browser und löst keine Buchung aus."],
    "Atlas places": ["Lieux de l’atlas","Lugares del atlas","Orte im Atlas"],
    "Compare two places": ["Comparer deux lieux","Comparar dos lugares","Zwei Orte vergleichen"],
    "Route sheet": ["Feuille de route","Itinerario","Routenplan"],
    "Start": ["Départ","Inicio","Start"],
    "Per place": ["Par lieu","Por lugar","Pro Ort"],
    "Places": ["Lieux","Lugares","Orte"],
    "Cities": ["Villes","Ciudades","Städte"],
    "Visit time": ["Durée de visite","Duración de la visita","Besuchsdauer"],
    "Chosen tours": ["Visites choisies","Visitas elegidas","Gewählte Touren"],
    "Times are estimates and exclude travel between places.": ["Durées estimées, hors trajets entre les lieux.","Tiempos estimados sin los desplazamientos entre lugares.","Geschätzte Zeiten ohne Wege zwischen den Orten."],
    "Print the sheet": ["Imprimer le parcours","Imprimir itinerario","Plan drucken"],
    "New sheet": ["Nouveau parcours","Nuevo itinerario","Neuer Plan"],
    "A route begins with a place.": ["Un parcours commence par un lieu.","Una ruta empieza con un lugar.","Eine Route beginnt mit einem Ort."],
    "Choose a place from the list to see it here.": ["Choisissez un lieu dans la liste pour le voir ici.","Elige un lugar de la lista para verlo aquí.","Wählen Sie einen Ort aus der Liste aus."],
    "Second place": ["Deuxième lieu","Segundo lugar","Zweiter Ort"],
    "First place": ["Premier lieu","Primer lugar","Erster Ort"],
    "None listed": ["Aucun","Ninguno","Keine"],
    "Two places, side by side": ["Deux lieux côte à côte","Dos lugares en paralelo","Zwei Orte im Vergleich"],
    "Figures come from the visit and review ledger, offers from the catalogue, and proximity from the graph.": ["Chiffres du registre des visites et avis, offres du catalogue et proximité du graphe.","Las cifras proceden del registro de visitas y reseñas, las ofertas del catálogo y la proximidad del grafo.","Zahlen aus dem Besuchs- und Bewertungsregister, Angebote aus dem Katalog und Entfernungsbeziehungen aus dem Graphen."],
    "Heritage": ["Patrimoine","Patrimonio","Kulturerbe"],
    "Completed visits": ["Visites terminées","Visitas completadas","Abgeschlossene Besuche"],
    "Lowest tour price": ["Tarif minimum","Precio mínimo","Günstigste Tour"],
    "Guides": ["Guides","Guías","Guides"],
    "Nearby": ["À proximité","Cerca","In der Nähe"],
    "Photograph record": ["Fiche photo","Ficha de la foto","Bildnachweis"],
    "Photographer": ["Photographe","Fotógrafo","Fotograf"],
    "Licence": ["Licence","Licencia","Lizenz"],
    "Public domain": ["Domaine public","Dominio público","Gemeinfrei"],
    "Source": ["Source","Fuente","Quelle"],
    "Previous": ["Précédent","Anterior","Zurück"],
    "Next": ["Suivant","Siguiente","Weiter"],
    "Compare with another place": ["Comparer avec un autre lieu","Comparar con otro lugar","Mit anderem Ort vergleichen"],
    "Copy a citation": ["Copier la référence","Copiar cita","Quellenangabe kopieren"],
    "Photograph and source": ["Photo et source","Foto y fuente","Foto und Quelle"],
    "Citation copied.": ["Référence copiée.","Cita copiada.","Quellenangabe kopiert."],
    "Citation": ["Référence","Cita","Quellenangabe"],
    "Removed from your route.": ["Retiré du parcours.","Se quitó de la ruta.","Aus der Route entfernt."],
    "Added to your route.": ["Ajouté au parcours.","Se añadió a la ruta.","Zur Route hinzugefügt."],
    "PALESTINE": ["PALESTINE","PALESTINA","PALÄSTINA"],
    "VISITED": ["VISITÉ","VISITADO","BESUCHT"],
    "ENTRY · VISITED": ["ENTRÉE · VISITÉ","ENTRADA · VISITADO","EINTRITT · BESUCHT"],
    "Not stamped yet": ["Sans tampon","Sin sello","Noch kein Stempel"],
    "visited on": ["visité le","visitado el","besucht am"],
    "Not visited yet": ["Pas encore visité","Aún sin visitar","Noch nicht besucht"],
    "Atlas of stories · Heritage": ["Atlas de récits · Patrimoine","Atlas de historias · Patrimonio","Atlas der Geschichten · Kulturerbe"],
    "Heritage passport": ["Passeport du patrimoine","Pasaporte del patrimonio","Kulturerbepass"],
    "Holder": ["Titulaire","Titular","Inhaber"],
    "of": ["sur","de","von"],
    "stamps": ["tampons","sellos","Stempel"],
    "Places stamped": ["Lieux tamponnés","Lugares con sello","Gestempelte Orte"],
    "places": ["lieux","lugares","Orte"],
    "Map of Palestine": ["Carte de Palestine","Mapa de Palestina","Karte von Palästina"],
    "MEDITERRANEAN SEA": ["MER MÉDITERRANÉE","MAR MEDITERRÁNEO","MITTELMEER"],
    "HERITAGE ATLAS": ["ATLAS DU PATRIMOINE","ATLAS DEL PATRIMONIO","KULTURERBE-ATLAS"],
    "The sixteen places on the map of Palestine. Choose a city to see its places.": ["Seize lieux sur la carte de Palestine. Choisissez une ville pour voir ses lieux.","Dieciséis lugares en el mapa de Palestina. Elige una ciudad para ver sus lugares.","Sechzehn Orte auf der Karte Palästinas. Wählen Sie eine Stadt, um ihre Orte zu sehen."],
    "FOUR CITIES, ONE MAP": ["QUATRE VILLES, UNE CARTE","CUATRO CIUDADES, UN MAPA","VIER STÄDTE, EINE KARTE"],
    "On this earth is what makes life worth living.": ["Sur cette terre, il y a ce qui mérite la vie.","En esta tierra hay algo por lo que vale la pena vivir.","Auf dieser Erde gibt es, was das Leben lebenswert macht."],
    "Mahmoud Darwish": ["Mahmoud Darwich","Mahmud Darwish","Mahmud Darwisch"],
    "From Nablus in the north to Jerusalem, Bethlehem and then Hebron in the south, one road runs past the sixteen places in the atlas. Choose a city to see its places.": ["De Naplouse au nord à Hébron au sud en passant par Jérusalem et Bethléem, une route relie les seize lieux de l’atlas. Choisissez une ville pour les découvrir.","Desde Nablus al norte, pasando por Jerusalén y Belén hasta Hebrón al sur, un camino une los dieciséis lugares del atlas. Elige una ciudad para descubrirlos.","Von Nablus im Norden über Jerusalem und Bethlehem bis nach Hebron im Süden verbindet eine Straße die sechzehn Orte des Atlas. Wählen Sie eine Stadt aus."],
    "A city in the atlas": ["Ville de l’atlas","Ciudad del atlas","Stadt im Atlas"],
    "The road between them": ["Route entre les villes","Camino entre ciudades","Verbindungsweg"],
    "Cities of the atlas": ["Villes de l’atlas","Ciudades del atlas","Städte im Atlas"],
    "The atlas network": ["Réseau de l’atlas","Red del atlas","Netzwerk des Atlas"],
    "Cities, their places and the guides who walk there. Point at a node to see its links, or open a place.": ["Villes, lieux et guides. Survolez un nœud pour voir ses liens ou ouvrez un lieu.","Ciudades, lugares y guías. Señala un nodo para ver sus enlaces o abre un lugar.","Städte, Orte und Guides. Zeigen Sie auf einen Knoten, um Verbindungen zu sehen, oder öffnen Sie einen Ort."],
    "Guide": ["Guide","Guía","Guide"],
    "Network of cities, places and guides": ["Réseau de villes, lieux et guides","Red de ciudades, lugares y guías","Netzwerk aus Städten, Orten und Guides"],
    "Nearby place": ["Lieu proche","Lugar cercano","Ort in der Nähe"],
    "Guide covering the area": ["Guide du secteur","Guía de la zona","Guide vor Ort"],
    "How this place connects": ["Liens avec ce lieu","Conexiones del lugar","Verbindungen dieses Ortes"],
    "Proximity and guide coverage, as the graph returned them with this page.": ["Lieux voisins et guides selon le graphe de cette page.","Lugares cercanos y guías según el grafo de esta página.","Nahe Orte und Guides aus dem Graphen dieser Seite."],
    "Place connections": ["Liens du lieu","Conexiones del lugar","Ortsverbindungen"],
    "A sketch of the walk and its stops": ["Croquis de la balade et de ses étapes","Croquis del paseo y sus paradas","Skizze des Rundgangs und seiner Stationen"],
    "An illustration of the walk, not a scaled map.": ["Schéma du parcours sans échelle.","Esquema del paseo sin escala.","Skizze des Rundgangs ohne Maßstab."],
    "The image could not be saved.": ["Enregistrement de l’image impossible.","No se pudo guardar la imagen.","Bild konnte nicht gespeichert werden."],
    "Saved to your device.": ["Enregistré sur votre appareil.","Guardada en tu dispositivo.","Auf Ihrem Gerät gespeichert."],
    "GREETINGS FROM": ["SOUVENIR DE","SALUDOS DESDE","GRÜSSE AUS"],
    "A card from the Palestine Heritage Atlas": ["Carte de l’Atlas du patrimoine palestinien","Postal del Atlas del patrimonio palestino","Karte aus dem palästinensischen Kulturerbe-Atlas"],
    "Made on the Palestine Heritage Atlas": ["Créé sur l’Atlas du patrimoine palestinien","Creada en el Atlas del patrimonio palestino","Erstellt im palästinensischen Kulturerbe-Atlas"],
    "Send a card from here": ["Envoyer une carte","Enviar una postal","Postkarte senden"],
    "Your message": ["Votre message","Tu mensaje","Ihre Nachricht"],
    "Signed": ["Signature","Firma","Unterschrift"],
    "Ink colour": ["Couleur de l’encre","Color de tinta","Schriftfarbe"],
    "Download the card": ["Télécharger la carte","Descargar postal","Karte herunterladen"],
    "Share it": ["Partager","Compartir","Teilen"],
    "The card is drawn in your browser and never sent to a server.": ["La carte est créée dans votre navigateur et ne quitte pas votre appareil.","La postal se crea en el navegador y no se envía a ningún servidor.","Die Karte entsteht in Ihrem Browser und wird an keinen Server gesendet."],
    "postcard-": ["carte-","postal-","postkarte-"],
    "A card from the Heritage Atlas": ["Une carte de l’Atlas du patrimoine","Una postal del Atlas del patrimonio","Eine Karte aus dem Kulturerbe-Atlas"],
    "Skip the opening": ["Passer l’introduction","Omitir introducción","Intro überspringen"],
    "Look": ["Voir","Ver","Ansehen"],
    "Open": ["Ouvrir","Abrir","Öffnen"],
    "Palestine Heritage Atlas.": ["Atlas du patrimoine palestinien.","Atlas del patrimonio palestino.","Palästinensischer Kulturerbe-Atlas."],
    "Places that hold memories. People who keep them alive.": ["Des lieux de mémoire. Des gens qui les font vivre.","Lugares con memoria. Personas que la mantienen viva.","Orte voller Erinnerungen. Menschen, die sie bewahren."],
    "Back to the beginning": ["Retour au début","Volver al inicio","Zum Anfang"],
    "A course project · Accounts, bookings and providers are demonstration data": ["Projet universitaire · Comptes, réservations et prestataires fictifs","Proyecto académico · Cuentas, reservas y proveedores de prueba","Studienprojekt · Konten, Buchungen und Anbieter sind Beispieldaten"],
    "Photography credits": ["Crédits photo","Créditos fotográficos","Bildnachweise"],
    "Photography from the places themselves": ["Photographies des lieux","Fotografías de los lugares","Aufnahmen vor Ort"],
    "Wikimedia Commons photography, cropped for the interface. Sources, photographers and licenses:": ["Photos Wikimedia Commons recadrées. Sources, photographes et licences","Fotos de Wikimedia Commons recortadas. Fuentes, autores y licencias","Zugeschnittene Fotos aus Wikimedia Commons. Quellen, Urheber und Lizenzen"],
    "Sebastia theatre in 4K": ["Théâtre de Sébaste en 4K","Teatro de Sebastia en 4K","Theater von Sebastia in 4K"],
    "Nave of the Church of the Nativity · Bethlehem": ["Nef de la basilique de la Nativité · Bethléem","Nave de la iglesia de la Natividad · Belén","Kirchenschiff der Geburtskirche · Bethlehem"],
    "Lamps and icons of the Church of the Nativity · Bethlehem": ["Lampes et icônes de la basilique de la Nativité · Bethléem","Lámparas e iconos de la iglesia de la Natividad · Belén","Lampen und Ikonen der Geburtskirche · Bethlehem"],
    "Star Street after the Old City restoration · Bethlehem": ["Rue de l’Étoile après restauration · Bethléem","Calle de la Estrella restaurada · Belén","Sternstraße nach der Restaurierung · Bethlehem"],
    "Shepherds’ Field Chapel · Beit Sahour": ["Chapelle du champ des Bergers · Beit Sahour","Capilla del Campo de los Pastores · Beit Sahour","Kapelle auf dem Hirtenfeld · Beit Sahour"],
    "Courtyard and ablution fountain of the Great Mosque · Nablus": ["Cour et fontaine de la Grande Mosquée · Naplouse","Patio y fuente de la Gran Mezquita · Nablus","Hof und Brunnen der Großen Moschee · Nablus"],
    "Old olive trees on Tel Rumeida · Hebron": ["Vieux oliviers de Tel Rumeida · Hébron","Olivos antiguos en Tel Rumeida · Hebrón","Alte Olivenbäume in Tel Rumeida · Hebron"],
    "An alley in the Old City · Nablus": ["Ruelle de la vieille ville · Naplouse","Callejón del casco antiguo · Nablus","Altstadtgasse · Nablus"],
    "Courtyard of Khan al-Wakala · Nablus": ["Cour du Khan Al Wakala · Naplouse","Patio de Khan Al Wakala · Nablus","Hof des Khan Al Wakala · Nablus"],
    "Minaret of the Great Mosque of Nablus · archival photograph": ["Minaret de la Grande Mosquée de Naplouse · archive","Minarete de la Gran Mezquita de Nablus · archivo","Minarett der Großen Moschee von Nablus · Archivbild"],
    "Jacob’s Well in the church crypt · Nablus": ["Puits de Jacob dans la crypte · Naplouse","Pozo de Jacob en la cripta · Nablus","Jakobsbrunnen in der Krypta · Nablus"],
    "Hebron Old City": ["Vieille ville d’Hébron","Casco antiguo de Hebrón","Altstadt von Hebron"],
    "Al Qazzazin Market": ["Marché des verriers","Mercado de los vidrieros","Glasbläsermarkt"],
    "Al Aqaba Quarter": ["Quartier Al Aqaba","Barrio de Al Aqaba","Viertel Al Aqaba"],
    "Church of the Nativity": ["Basilique de la Nativité","Iglesia de la Natividad","Geburtskirche"],
    "Great Mosque of Nablus": ["Grande Mosquée de Naplouse","Gran Mezquita de Nablus","Große Moschee von Nablus"],
    "Jacob’s Well": ["Puits de Jacob","Pozo de Jacob","Jakobsbrunnen"],
    "Star Street": ["Rue de l’Étoile","Calle de la Estrella","Sternstraße"],
    "Old Beit Sahour": ["Vieux Beit Sahour","Casco antiguo de Beit Sahour","Altstadt von Beit Sahour"],
    "Nablus Old City": ["Vieille ville de Naplouse","Casco antiguo de Nablus","Altstadt von Nablus"],
    "Sebastia": ["Sébaste","Sebastia","Sebastia"],
    "Roman theatre in Sebastia · Nablus": ["Théâtre romain de Sébaste · Naplouse","Teatro romano de Sebastia · Nablus","Römisches Theater in Sebastia · Nablus"],
    "Khan Guesthouse": ["Maison d’hôtes du Khan","Posada del Khan","Pension Khan"],
    "Stone markets branch into the lanes of local craftspeople.": ["Les marchés de pierre s’ouvrent sur les ruelles des artisans.","Los mercados de piedra dan paso a callejuelas de artesanos.","Von den steinernen Märkten führen Gassen zu den Werkstätten."],
    "A walk between craft shops and the details of old shopfronts.": ["Promenade entre les ateliers et les devantures anciennes.","Un paseo por talleres y fachadas antiguas.","Ein Spaziergang zwischen Werkstätten und alten Ladenfronten."],
    "Discover arches and courtyards at street level.": ["Observez les arches et les cours depuis la rue.","Descubre arcos y patios desde la calle.","Entdecken Sie Bögen und Höfe von der Straße aus."],
    "The church stands beside Manger Square in Bethlehem. The Door of Humility leads to a column-lined nave, with the Grotto of the Nativity beneath the altar.": ["Près de la place de la Mangeoire à Bethléem, la porte de l’Humilité ouvre sur la nef bordée de colonnes. La grotte de la Nativité se trouve sous l’autel.","Junto a la plaza del Pesebre en Belén, la Puerta de la Humildad da paso a una nave con columnas. La gruta de la Natividad está bajo el altar.","Am Krippenplatz in Bethlehem führt die Demutspforte in das von Säulen gesäumte Kirchenschiff. Unter dem Altar liegt die Geburtsgrotte."],
    "Northwest of Nablus, Sebastia brings together Roman ruins and the historic town square. The Mosque of Nabi Yahya overlooks the square, and stone columns stand in the archaeological site.": ["Au nord-ouest de Naplouse, Sébaste réunit des vestiges romains et une place historique dominée par la mosquée Nabi Yahya. Des colonnes de pierre se dressent sur le site.","Al noroeste de Nablus, Sebastia reúne ruinas romanas y una plaza histórica dominada por la mezquita de Nabi Yahya. En el yacimiento se alzan columnas de piedra.","Nordwestlich von Nablus liegen in Sebastia römische Ruinen und ein historischer Platz unterhalb der Nabi-Yahya-Moschee. Steinsäulen prägen die Ausgrabungsstätte."],
    "Near the eastern entrance of the mosque, Al-Nasr and Al-Khan streets meet at the eastern edge of Nablus Old City. An ablution pool stands in its courtyard and a cylindrical minaret rises above its northern facade.": ["À l’est de la vieille ville de Naplouse, les rues Al-Nasr et Al-Khan se croisent près de l’entrée de la mosquée. Un bassin occupe la cour et un minaret cylindrique domine la façade nord.","En el este del casco antiguo de Nablus, las calles Al-Nasr y Al-Khan se cruzan junto a la entrada de la mezquita. Hay una pila de abluciones en el patio y un minarete cilíndrico al norte.","Am Ostrand der Altstadt von Nablus treffen Al-Nasr- und Al-Khan-Straße am Moscheeeingang aufeinander. Im Hof liegt ein Waschbecken, an der Nordfassade erhebt sich ein rundes Minarett."],
    "The well lies in the church crypt in Balata, east of Nablus. The historical photograph shows the well in the late nineteenth century.": ["Le puits se trouve dans la crypte de l’église à Balata, à l’est de Naplouse. La photo date de la fin du XIXe siècle.","El pozo se halla en la cripta de la iglesia de Balata, al este de Nablus. La foto es de finales del siglo XIX.","Der Brunnen liegt in der Krypta der Kirche in Balata östlich von Nablus. Das Foto stammt vom Ende des 19. Jahrhunderts."],
    "A walk to discover stone doorways and windows overlooking the street.": ["Découvrez les portes de pierre et les fenêtres donnant sur la rue.","Descubre portales de piedra y ventanas que dan a la calle.","Entdecken Sie Steinportale und Fenster zur Straße."],
    "An introduction to local stories and olive-wood craftsmanship.": ["Découvrez les récits locaux et le travail du bois d’olivier.","Conoce las historias locales y la talla de madera de olivo.","Lokale Geschichten und das Schnitzen von Olivenholz."],
    "A route through khans and markets, exploring the history of local crafts.": ["Un parcours entre caravansérails et marchés sur les traces de l’artisanat.","Una ruta por posadas y mercados para conocer la historia artesanal.","Durch Karawansereien und Märkte auf den Spuren des Handwerks."],
    "Explore the courtyard and the khan’s role in the journeys of merchants.": ["Découvrez la cour et le rôle du khan dans les voyages des marchands.","Explora el patio y el papel del kan en los viajes de los mercaderes.","Erkunden Sie den Hof und die Bedeutung des Khans für reisende Händler."],
    "An archaeological site exploring the origins of ancient settlement in Hebron.": ["Un site archéologique sur les premières traces de peuplement d’Hébron.","Un yacimiento que revela los primeros asentamientos de Hebrón.","Eine Ausgrabungsstätte zur frühen Besiedlung Hebrons."],
    "A market in Hebron Old City": ["Marché de la vieille ville d’Hébron","Mercado del casco antiguo de Hebrón","Markt in der Altstadt von Hebron"],
    "Ibrahimi Mosque · Hebron": ["Mosquée Ibrahimi · Hébron","Mezquita Ibrahimi · Hebrón","Ibrahimi-Moschee · Hebron"],
    "Historic Al Aqaba Quarter · Hebron": ["Quartier historique Al Aqaba · Hébron","Barrio histórico de Al Aqaba · Hebrón","Historisches Viertel Al Aqaba · Hebron"],
    "Inside a Beit Sahour home · archival photograph": ["Maison de Beit Sahour · archive","Casa de Beit Sahour · archivo","Haus in Beit Sahour · Archivbild"],
    "Old City · Nablus": ["Vieille ville · Naplouse","Casco antiguo · Nablus","Altstadt · Nablus"],
    "Around the khan: Nablus Old City": ["Autour du khan à Naplouse","Alrededores del kan de Nablus","Rund um den Khan in Nablus"],
    "Remains of the Western Pool at Tel Rumeida · Hebron": ["Bassin ouest de Tel Rumeida · Hébron","Estanque occidental de Tel Rumeida · Hebrón","Westbecken von Tel Rumeida · Hebron"],
    "Opening times arranged in this demonstration": ["Horaires sur demande dans cette démo","Horario acordado en esta demo","Öffnungszeiten nach Absprache in der Demo"],
    "A demonstration guesthouse near the walking route": ["Maison d’hôtes de démonstration près du parcours","Alojamiento de prueba junto a la ruta","Beispielpension nahe der Route"],
    "Demonstration local guide": ["Guide local de démonstration","Guía local de prueba","Lokaler Beispielguide"],
    "Double room": ["Chambre double","Habitación doble","Doppelzimmer"],
    "Walking tours": ["Visites à pied","Recorridos a pie","Rundgänge"],
    "Breakfast": ["Petit déjeuner","Desayuno","Frühstück"],
    "Follow your tours and stays here. This demonstration lets you simulate provider confirmation and record completed visits.": ["Suivez vos visites et vos séjours. Simulez la confirmation du prestataire et enregistrez vos visites terminées.","Consulta visitas y estancias. Simula la confirmación del proveedor y registra las visitas completadas.","Verwalten Sie Touren und Aufenthalte. Simulieren Sie die Bestätigung durch den Anbieter und erfassen Sie abgeschlossene Besuche."],
    "Visits are counted when bookings are completed. These insights combine sample records with visits made in this demonstration.": ["Les visites sont comptées à la fin de la réservation. Ces chiffres combinent les exemples et les visites de cette démo.","Las visitas cuentan al completar la reserva. Las estadísticas combinan datos de ejemplo y visitas de esta demo.","Besuche zählen nach Abschluss der Buchung. Die Statistik umfasst Beispieldaten und Besuche aus dieser Demo."],
    "of reviews awarded four or five stars. Average ": ["des avis donnent quatre ou cinq étoiles. Moyenne ","de las reseñas dan cuatro o cinco estrellas. Media ","der Bewertungen vergaben vier oder fünf Sterne. Durchschnitt "],
    "Immediate booking and review demonstration": ["Réservation et avis immédiats en démo","Reserva y reseña inmediatas de prueba","Demo mit sofortiger Buchung und Bewertung"],
    "Choose a future date": ["Choisir une date à venir","Elegir una fecha futura","Künftiges Datum wählen"],
    "Sign in to see your bookings and reviews.": ["Connectez-vous pour voir vos réservations et avis.","Inicia sesión para ver tus reservas y reseñas.","Melden Sie sich an, um Buchungen und Bewertungen zu sehen."],
    "Be the first to review a service after completing your booking.": ["Donnez le premier avis après votre visite.","Escribe la primera reseña tras completar tu visita.","Schreiben Sie nach Ihrem Besuch die erste Bewertung."],
    "No options are currently listed for this site.": ["Aucune offre pour le moment.","No hay ofertas por ahora.","Derzeit keine Angebote."],
    "No nearby sites are currently linked.": ["Aucun lieu voisin associé.","No hay lugares cercanos vinculados.","Keine Orte in der Nähe verknüpft."],
    "No bookings yet. ": ["Aucune réservation. ","Todavía no hay reservas. ","Noch keine Buchungen. "],
    "We could not complete your request. Please try again.": ["Échec de la demande. Réessayez.","No se pudo completar la solicitud. Reintenta.","Anfrage fehlgeschlagen. Bitte erneut versuchen."],
    "Could not load the data. Check the database services.": ["Données indisponibles. Vérifiez les bases de données.","Error de carga. Revisa las bases de datos.","Ladefehler. Prüfen Sie die Datenbanken."],
    "Could not connect to the services. Check your bookings before trying again.": ["Connexion impossible. Vérifiez vos réservations avant de réessayer.","Error de conexión. Revisa tus reservas antes de reintentar.","Verbindung fehlgeschlagen. Prüfen Sie vor dem nächsten Versuch Ihre Buchungen."],
    "The email or password is incorrect.": ["E-mail ou mot de passe incorrect.","Correo o contraseña incorrectos.","E-Mail oder Passwort falsch."],
    "This email is registered, or this booking has already been reviewed.": ["E-mail déjà utilisé ou avis déjà publié.","Correo ya registrado o reserva ya valorada.","E-Mail bereits vergeben oder Buchung bereits bewertet."],
    "Enter a valid email and a password of 8 to 128 characters.": ["Utilisez un e-mail valide et un mot de passe de 8 à 128 caractères.","Usa un correo válido y una contraseña de 8 a 128 caracteres.","Gültige E-Mail und Passwort mit 8 bis 128 Zeichen eingeben."],
    "Check your name, interests and language.": ["Vérifiez nom, intérêts et langue.","Revisa nombre, intereses e idioma.","Prüfen Sie Name, Interessen und Sprache."],
    "Departure must be after arrival.": ["Le départ doit suivre l’arrivée.","La salida debe ser posterior a la llegada.","Abreise muss nach der Anreise liegen."],
    "Set both arrival and departure.": ["Indiquez l’arrivée et le départ.","Indica llegada y salida.","Anreise und Abreise angeben."],
    "Choose a rating from 1 to 5 and write a short review.": ["Donnez une note de 1 à 5 et un court avis.","Elige entre 1 y 5 y escribe una reseña breve.","Vergeben Sie 1 bis 5 Sterne und schreiben Sie eine kurze Bewertung."],
    "Check the date and booking status, then try again.": ["Vérifiez la date et l’état de la réservation, puis réessayez.","Revisa la fecha y el estado de la reserva y vuelve a intentarlo.","Datum und Buchungsstatus prüfen und erneut versuchen."],
    "Too many sign-in attempts. Try again in five minutes.": ["Trop de tentatives. Réessayez dans cinq minutes.","Demasiados intentos. Reintenta en cinco minutos.","Zu viele Versuche. In fünf Minuten erneut versuchen."],
    "Sign in to complete your booking.": ["Connectez-vous pour terminer la réservation.","Inicia sesión para completar la reserva.","Zum Abschließen der Buchung anmelden."],
    "This booking was not found in your account.": ["Réservation introuvable dans votre compte.","No encontramos esta reserva en tu cuenta.","Buchung in Ihrem Konto nicht gefunden."],
    "Create an account": ["Créer un compte","Crear una cuenta","Konto erstellen"],
    "Create account": ["Créer le compte","Crear cuenta","Konto anlegen"],
    "I have an account": ["J’ai déjà un compte","Ya tengo cuenta","Ich habe ein Konto"],
    "Book a stay": ["Réserver un séjour","Reservar estancia","Aufenthalt buchen"],
    "Book a tour": ["Réserver une visite","Reservar visita","Tour buchen"],
    "Booking schedule": ["Date de réservation","Fecha de reserva","Buchungstermin"],
    "Arrival": ["Arrivée","Llegada","Anreise"],
    "Departure": ["Départ","Salida","Abreise"],
    "Tour date": ["Date de visite","Fecha de visita","Tourdatum"],
    "Request booking": ["Demander une réservation","Solicitar reserva","Buchung anfragen"],
    "Confirm demonstration booking": ["Confirmer la réservation fictive","Confirmar reserva de prueba","Demobuchung bestätigen"],
    "Mark visit completed": ["Terminer la visite","Marcar visita completada","Besuch abschließen"],
    "Cancel booking": ["Annuler la réservation","Cancelar reserva","Buchung stornieren"],
    "Review your experience": ["Évaluer votre expérience","Valora tu experiencia","Erlebnis bewerten"],
    "Save review": ["Enregistrer l’avis","Guardar reseña","Bewertung speichern"],
    "Rating": ["Note","Puntuación","Sterne"],
    "Your review": ["Votre avis","Tu reseña","Ihre Bewertung"],
    "Site details": ["Détails du lieu","Detalles del lugar","Ortsdetails"],
    "Your rating": ["Votre note","Tu puntuación","Ihre Note"],
    "Visitor satisfaction": ["Satisfaction des visiteurs","Satisfacción del visitante","Besucherzufriedenheit"],
    "Most visited places": ["Lieux les plus visités","Lugares más visitados","Meistbesuchte Orte"],
    "Peak seasons": ["Haute saison","Temporada alta","Hochsaison"],
    "Guide ratings": ["Notes des guides","Valoraciones de guías","Bewertungen der Guides"],
    "Site ratings": ["Notes des lieux","Valoraciones de lugares","Bewertungen der Orte"],
    "January – March": ["Janvier – mars","Enero – marzo","Januar – März"],
    "April – June": ["Avril – juin","Abril – junio","April – Juni"],
    "July – September": ["Juillet – septembre","Julio – septiembre","Juli – September"],
    "October – December": ["Octobre – décembre","Octubre – diciembre","Oktober – Dezember"],
    "The place & its heritage": ["Le lieu et son patrimoine","El lugar y su patrimonio","Ort und Kulturerbe"],
    "A suggested walk": ["Balade suggérée","Paseo sugerido","Vorgeschlagener Rundgang"],
    "Tours with local guides": ["Visites avec guides locaux","Visitas con guías locales","Touren mit lokalen Guides"],
    "Visitor reviews": ["Avis des visiteurs","Reseñas de visitantes","Besucherbewertungen"],
    "Guides covering the area": ["Guides du secteur","Guías de la zona","Guides vor Ort"],
    "Nearby places": ["Lieux proches","Lugares cercanos","Orte in der Nähe"],
    "No ratings yet": ["Aucun avis","Sin valoraciones","Noch keine Bewertungen"],
    "No guide listed": ["Aucun guide","Sin guía","Kein Guide"],
    "Book this tour": ["Réserver la visite","Reservar visita","Tour buchen"],
    "Book this stay": ["Réserver le séjour","Reservar estancia","Aufenthalt buchen"],
    "Arabic & English": ["Arabe et anglais","Árabe e inglés","Arabisch und Englisch"],
    "Walking tour in ": ["Visite à pied · ","Paseo por ","Rundgang · "],
    "Guide ": ["Guide ","Guía ","Guide "],
    "Visitor profile": ["Profil visiteur","Perfil de visitante","Besucherprofil"],
    "Sign out": ["Se déconnecter","Cerrar sesión","Abmelden"],
    "Request unsuccessful": ["Échec de la demande","Error de solicitud","Anfrage fehlgeschlagen"],
    "Archaeology": ["Archéologie","Arqueología","Archäologie"],
    "Crafts": ["Artisanat","Artesanía","Handwerk"],
    "Architecture": ["Architecture","Arquitectura","Architektur"],
    "Walk: ": ["Balade · ","Paseo · ","Rundgang · "],
    " with ": [" avec "," con "," mit "],
    "Stay": ["Séjour","Estancia","Aufenthalt"],
    " out of 5 across ": [" sur 5 pour "," de 5 en "," von 5 aus "],
    " reviews.": [" avis."," reseñas."," Bewertungen."],
    "Living heritage": ["Patrimoine vivant","Patrimonio vivo","Lebendiges Kulturerbe"],
    "Tours and stays": ["Visites et séjours","Visitas y estancias","Touren und Unterkünfte"],
    "places in the atlas": ["lieux dans l’atlas","lugares en el atlas","Orte im Atlas"],
    "cities": ["villes","ciudades","Städte"],
    "local guides": ["guides locaux","guías locales","lokale Guides"],
    "guided walks": ["visites guidées","visitas guiadas","Führungen"],
    "guesthouses": ["maisons d’hôtes","alojamientos","Pensionen"],
    "Through its stone": ["Par la pierre","Por sus piedras","Durch den Stein"],
    "Through its makers": ["Par les artisans","Por sus artesanos","Durch das Handwerk"],
    "Through its past": ["Par le passé","Por su pasado","Durch die Geschichte"],
    "AN INVITATION TO WALK": ["INVITATION À LA BALADE","INVITACIÓN A CAMINAR","EINLADUNG ZUM RUNDGANG"],
    "A PLACE TO STAY": ["OÙ SÉJOURNER","DÓNDE ALOJARSE","ÜBERNACHTEN"],
    "tour": ["visite","visita guiada","Tour"],
    "tours": ["visites","visitas guiadas","Touren"],
    "visit": ["visite","visita","Besuch"],
    "visits": ["visites","visitas","Besuche"],
    "review": ["avis","reseña","Bewertung"],
    "reviews": ["avis","reseñas","Bewertungen"],
    "hour": ["heure","hora","Stunde"],
    "hours": ["heures","horas","Stunden"],
    "minute": ["minute","minuto","Minute"],
    "minutes": ["minutes","minutos","Minuten"],
    "place to discover": ["lieu à découvrir","lugar por descubrir","Ort zu entdecken"],
    "places to discover": ["lieux à découvrir","lugares por descubrir","Orte zu entdecken"],
    "guide": ["guide","guía","Guide"],
    "guides": ["guides","guías","Guides"],
    "nearby place": ["lieu proche","lugar cercano","Ort in der Nähe"],
    "nearby places": ["lieux proches","lugares cercanos","Orte in der Nähe"],
    "guesthouse": ["maison d’hôtes","alojamiento","Pension"],
    "Stone that holds memories. Markets that follow the rhythm of their people. Discover the lanes and crafts connecting a city to its community.": ["Des pierres chargées de mémoire et des marchés au rythme des habitants. Découvrez les ruelles et les métiers qui relient la ville à ses habitants.","Piedras con memoria y mercados al ritmo de su gente. Descubre las calles y oficios que unen la ciudad a sus habitantes.","Steine voller Erinnerungen und Märkte im Rhythmus der Stadt. Entdecken Sie die Gassen und das Handwerk ihrer Bewohner."],
    "From Manger Square to Star Street, discover a city best read on foot, one doorway at a time.": ["De la place de la Mangeoire à la rue de l’Étoile, découvrez la ville à pied, de porte en porte.","De la plaza del Pesebre a la calle de la Estrella, descubre la ciudad a pie, puerta a puerta.","Vom Krippenplatz bis zur Sternstraße entdecken Sie die Stadt zu Fuß, Tür für Tür."],
    "Khans, courtyards and markets. Look closer at local craftsmanship and the stories of the old city.": ["Caravansérails, cours et marchés. Découvrez l’artisanat et les histoires de la vieille ville.","Posadas, patios y mercados. Conoce la artesanía y las historias del casco antiguo.","Karawansereien, Höfe und Märkte. Entdecken Sie Handwerk und Geschichten der Altstadt."],
    "Explore the heritage of hand-blown glass, artisan shops and stone storefronts in the Glassmakers’ Market in Hebron.": ["Au marché des verriers d’Hébron, découvrez le verre soufflé, les ateliers et les devantures de pierre.","En el mercado de los vidrieros de Hebrón, descubre el vidrio soplado, los talleres y las fachadas de piedra.","Entdecken Sie auf dem Glasbläsermarkt in Hebron mundgeblasenes Glas, Werkstätten und steinerne Ladenfronten."],
    "Listen to the guide explain the Grotto of the Nativity.": ["Écoutez le guide raconter l’histoire de la grotte de la Nativité.","Escucha al guía hablar de la gruta de la Natividad.","Hören Sie die Erläuterungen zur Geburtsgrotte."],
    "Observe the rows of columns in the nave.": ["Observez les rangées de colonnes de la nef.","Observa las filas de columnas de la nave.","Betrachten Sie die Säulenreihen im Kirchenschiff."],
    "Begin at the Door of Humility at the church entrance.": ["Commencez à la porte de l’Humilité, à l’entrée de la basilique.","Empieza en la Puerta de la Humildad, a la entrada de la iglesia.","Beginnen Sie an der Demutspforte am Kircheneingang."],
    "The old city preserves an urban fabric shaped in the Mamluk period. Its markets and lanes reveal the connection between trade and everyday life around the Ibrahimi Mosque. It was inscribed on the World Heritage List in 2017. ": ["La vieille ville conserve son tissu urbain mamelouk. Ses marchés et ruelles témoignent de la vie quotidienne autour de la mosquée Ibrahimi. Elle est inscrite au patrimoine mondial depuis 2017. ","El casco antiguo conserva su trazado mameluco. Sus mercados y calles muestran la vida cotidiana junto a la mezquita Ibrahimi. Es Patrimonio Mundial desde 2017. ","Die Altstadt bewahrt ihre Struktur aus der Mamlukenzeit. Märkte und Gassen zeigen das Alltagsleben an der Ibrahimi-Moschee. Seit 2017 gehört sie zum Welterbe. "],
    "UNESCO World Heritage listing": ["Patrimoine mondial de l’UNESCO","Patrimonio Mundial de la UNESCO","UNESCO-Welterbe"],
    "Begin at the market entrance and observe the stone arch.": ["Observez l’arche de pierre à l’entrée du marché.","Observa el arco de piedra a la entrada del mercado.","Betrachten Sie den Steinbogen am Markteingang."],
    "Follow your guide through the lanes branching off the market.": ["Suivez votre guide dans les ruelles du marché.","Sigue al guía por las callejuelas del mercado.","Folgen Sie Ihrem Guide in die Marktgassen."],
    "Pause at a shopfront and explore how local crafts relate to the place.": ["Devant une boutique, découvrez les liens entre le lieu et ses métiers.","Detente ante una tienda y descubre la relación entre los oficios y el lugar.","Erkunden Sie vor einem Laden das örtliche Handwerk."],
    "Discover the story behind the market’s name with your guide.": ["Demandez au guide l’origine du nom du marché.","Descubre con tu guía el origen del nombre del mercado.","Erfahren Sie, woher der Markt seinen Namen hat."],
    "Compare shopfronts and their entrances.": ["Comparez les devantures et leurs entrées.","Compara las fachadas y las entradas de las tiendas.","Vergleichen Sie Ladenfronten und Eingänge."],
    "Ask about the crafts remembered by the people of the market.": ["Interrogez les gens du marché sur les métiers d’autrefois.","Pregunta por los oficios que recuerda la gente del mercado.","Fragen Sie die Händler nach früheren Handwerken."],
    "Observe the shape of the alley from its entrance.": ["Observez la ruelle depuis son entrée.","Observa la forma del callejón desde la entrada.","Betrachten Sie die Gasse vom Eingang aus."],
    "Compare arches and doors along the lane.": ["Comparez les arches et les portes de la ruelle.","Compara los arcos y puertas de la calle.","Vergleichen Sie Bögen und Türen in der Gasse."],
    "Sketch the relationship between the street and courtyard.": ["Dessinez le lien entre la rue et la cour.","Dibuja la relación entre calle y patio.","Skizzieren Sie die Verbindung von Straße und Hof."],
    "Start with an overview of the square.": ["Prenez une vue d’ensemble de la place.","Empieza con una vista general de la plaza.","Verschaffen Sie sich einen Überblick über den Platz."],
    "Follow the directions of the streets leading into it.": ["Repérez les rues menant à la place.","Observa las calles que llevan a la plaza.","Folgen Sie dem Verlauf der einmündenden Straßen."],
    "Explore how the square brings residents and visitors together.": ["Observez les rencontres entre habitants et visiteurs.","Observa cómo se reúnen vecinos y visitantes.","Beobachten Sie die Begegnungen auf dem Platz."],
    "Begin at a stone facade overlooking the street.": ["Commencez devant une façade en pierre.","Empieza frente a una fachada de piedra.","Beginnen Sie vor einer Steinfassade."],
    "Look closely at the details of doors and windows.": ["Examinez les détails des portes et fenêtres.","Fíjate en los detalles de puertas y ventanas.","Betrachten Sie die Details an Türen und Fenstern."],
    "Compare how the ground and upper floors are used.": ["Comparez les usages du rez-de-chaussée et des étages.","Compara los usos de la planta baja y los pisos superiores.","Vergleichen Sie die Nutzung der Stockwerke."],
    "Begin in one of the town’s lanes.": ["Commencez dans une ruelle de la ville.","Empieza en una callejuela del pueblo.","Beginnen Sie in einer Gasse des Ortes."],
    "Learn about olive wood and its use in local crafts.": ["Découvrez le travail du bois d’olivier.","Conoce el uso artesanal de la madera de olivo.","Entdecken Sie die Verarbeitung von Olivenholz."],
    "Hear how the craft is passed between generations.": ["Écoutez comment le métier se transmet.","Escucha cómo se transmite el oficio entre generaciones.","Erfahren Sie, wie das Handwerk weitergegeben wird."],
    "Follow a route connecting the market to the khans.": ["Suivez le chemin du marché aux caravansérails.","Sigue la ruta del mercado a las posadas.","Gehen Sie vom Markt zu den Karawansereien."],
    "Notice the changing rhythm between shops and courtyards.": ["Observez l’alternance de boutiques et de cours.","Observa cómo se alternan tiendas y patios.","Achten Sie auf den Wechsel von Läden und Höfen."],
    "Explore the role of craftspeople in market life.": ["Découvrez le rôle des artisans au marché.","Descubre el papel de los artesanos en el mercado.","Erkunden Sie die Rolle des Handwerks auf dem Markt."],
    "Observe the entrance to the khan.": ["Observez l’entrée du khan.","Observa la entrada del kan.","Betrachten Sie den Eingang zum Khan."],
    "Explore the courtyard and its relationship to the surrounding rooms.": ["Explorez la cour et les pièces qui l’entourent.","Explora el patio y las habitaciones que lo rodean.","Erkunden Sie den Hof und die umliegenden Räume."],
    "Consider how this layout served visitors and merchants.": ["Imaginez comment visiteurs et marchands utilisaient les lieux.","Piensa cómo usaban este espacio visitantes y comerciantes.","Überlegen Sie, wie Besucher und Händler die Anlage nutzten."],
    "Locate the hill in relation to Hebron.": ["Situez la colline par rapport à Hébron.","Ubica la colina respecto a Hebrón.","Bestimmen Sie die Lage des Hügels zu Hebron."],
    "Explore how archaeologists distinguish layers of settlement.": ["Découvrez comment les archéologues distinguent les couches d’occupation.","Descubre cómo se distinguen las capas de asentamiento.","Erfahren Sie, wie Archäologen Siedlungsschichten unterscheiden."],
    "Finish with a sketch linking the terrain to early settlements.": ["Dessinez le relief et les premiers peuplements.","Dibuja el terreno y los primeros asentamientos.","Skizzieren Sie Gelände und frühe Siedlungen."],
  };
  const languageIndex = { fr: 0, es: 1, de: 2 };
  const local = (en) => extra[en]?.[languageIndex[language]] ?? en;
  const t = (ar, en) => language === "ar" ? ar : local(en);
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
    "تحقّق من بيانات الطلب.": "Check the request details.",
    "تعذّر إنشاء الحساب بهذا البريد.": "Could not create an account with this email.",
    "تحقق من البريد وكلمة المرور.": "The email or password is incorrect.",
    "سجّل الدخول أولًا.": "Please sign in first.",
    "تعذّر تحديث الحجز في حالته الحالية.": "Check the date and booking status, then try again.",
    "تعذّر الاتصال بالخدمة.": "The service is unavailable.",
    "في سوق القزازين بالخليل تستكشف تراث صناعة الزجاج اليدوي وأسواق الحرفيين والواجهات الحجرية.":
      "Explore the heritage of hand-blown glass, artisan shops and stone storefronts in the Glassmakers’ Market in Hebron.",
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
    if (language === "ar") return result;
    if (!/\p{Script=Arabic}/u.test(result)) return local(result);
    for (const [ar, en] of dictionary) {
      if (result.includes(ar)) result = result.split(ar).join(local(en));
    }
    return result.replaceAll("، ", ", ");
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
    document.getElementById("languageCode").textContent = language.toUpperCase();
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
    if (!Object.hasOwn(locales, next)) return;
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
    القدس: {
      en: "Jerusalem",
      place: "قبة الصخرة",
      ar: "من درجات باب العامود إلى أسواق البلدة القديمة، تأمّل زخارف قبة الصخرة واكتشف آثار فلسطين في متحف روكفلر.",
      description: "From the steps of Damascus Gate to the Old City markets, discover the tiles of the Dome of the Rock and the archaeology of Palestine at the Rockefeller Museum.",
    },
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
    const sceneNames = ["الخليل", "القدس", "بيت لحم", "نابلس"].filter((name) =>
      catalogue.cities.some((c) => c.name === name),
    );
    const sceneNavigation = `<div class="hero-scenes" role="group" aria-label="${t("مشاهد من فلسطين", "Scenes from Palestine")}"><div class="scene-head"><p class="scene-heading">${t("نافذة على المكان", "A WINDOW INTO THE PLACE")}</p><button type="button" class="scene-pause" aria-pressed="false" data-pause="${t("إيقاف التنقل", "Pause")}" data-play="${t("تابع التنقل", "Play")}">${t("إيقاف التنقل", "Pause")}</button></div><div class="scene-options">${sceneNames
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
      <div class="hero-content"><p class="eyebrow">${t("فلسطين، كما تُعاش", "PALESTINE, AS IT IS LIVED")}</p><h1 id="heroTitle" class="hero-title">${t("هنا، تستمرّ<br>الحكاية.", "A place.<br>A thousand<br><em>stories.</em>")
        .split("<br>")
        .map((line) => `<span class="title-line">${line}</span>`)
        .join("")}</h1><p>${t("حارات تحمل الذاكرة، وحرف يرويها أهلها. اكتشف التراث الحي، وخذ وقتك في التعرّف إليه.", "Walk its old streets. Meet the people who keep its crafts alive. Discover the living heritage of Palestine, at your own pace.")}</p><button class="button-light" data-act="explore">${t("استكشف فلسطين", "Explore Palestine")}</button></div>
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
          `<div><dt>${t(ar, en)}</dt><dd class="figure" data-value="${n}">${Number(n).toLocaleString(locale())}</dd></div>`,
      )
      .join("")}</dl>
    <section id="introduction" class="heritage-intro wrap chapter"><div class="intro-copy reveal"><p class="eyebrow">${t("ذاكرة المكان، حياة الناس", "THE LIVING HERITAGE")}</p><h2>${t("أكثر من مكان.<br>حياة تُروى.", "Not just places.<br><em>Ways of life.</em>")}</h2><p>${t("في الأزقة القديمة، خلف كل باب حكاية. في الزجاج المصنوع يدويًا، وفي تفاصيل الحجر، يبقى التراث جزءًا من الحياة اليومية.", "In the old streets, every doorway holds a story. In hand-worked glass and the details of stone, heritage remains part of everyday life.")}</p><p>${t("هذا الأطلس دعوة لتقترب: من المكان، ومن الناس الذين يعرفونه، ومن تجربة تترك فيك أثرًا.", "This atlas is an invitation to look closer: at a place, the people who know it, and the experiences that stay with you.")}</p>${interests}</div><div class="intro-mosaic"><figure class="intro-image reveal image-reveal">${image("hebron-glass.jpg", "من حرفة المدينة: الزجاج الخليلي")}<figcaption>${t("من حرفة المدينة: الزجاج الخليلي", "The craft of the city: Hebron glass")}</figcaption></figure><figure class="mosaic-detail reveal">${image("aqaba.jpg", "حارة العقابة التاريخية · الخليل")}<figcaption>${t("حكايات في الحجر.", "Stories, set in stone.")}</figcaption></figure><span class="mosaic-word" aria-hidden="true">${t("أثر.", "Traces.")}</span></div></section>
    <section class="manifesto wrap" aria-label="${t("عن الأطلس", "About the atlas")}"><div>${Tatreez.atlasVerse(catalogue)}${Tatreez.atlasMap(catalogue)}</div></section>
    ${marquee(catalogue)}
    <section id="explore" class="explore-section wrap chapter"><p class="eyebrow reveal">${t("اقترب من التفاصيل", "LOOK A LITTLE CLOSER")}</p><div class="section-label reveal"><h2 class="section-title">${t("لكل مكان حكاية.", "Every place,<br><em>a story.</em>")}</h2><p>${t("أسواق، حارات، وآثار. اختر ما يلفتك، وتعرّف إلى تفاصيله ومرشديه وخدماته القريبة.", "Markets, lanes and archaeology. Find your place, meet its guides and discover what is nearby.")}</p></div><div class="filters"><label class="search-box">${t("ابحث عن موقع", "Find a place")}<span class="search-field"><svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="search" type="search" placeholder="${t("اسم الموقع أو وصفه", "A place, a craft, a story…")}"></span></label><fieldset class="search-method" hidden><legend>${t("طريقة البحث", "Search method")}</legend><div class="search-method-options"><label><input type="radio" name="search-mode" value="name" checked> ${t("بالاسم أو التهجئة", "Name or spelling")}</label><label><input type="radio" name="search-mode" value="meaning"> ${t("بمعنى الوصف", "Meaning of the description")}</label></div></fieldset><label>${t("المدينة", "City")}<select id="city"><option value="">${t("كل المدن", "All cities")}</option>${catalogue.cities.map((c) => `<option value="${esc(c.id)}">${esc(text(c.name))}</option>`).join("")}</select></label><label>${t("التراث", "Your interest")}<select id="tag"><option value="">${t("كل الأنواع", "All interests")}</option>${["آثار", "حرف", "عمارة"].map((tag) => `<option value="${tag}">${text(tag)}</option>`).join("")}</select></label><div class="search-suggest" role="group" aria-label="${t("اقتراحات للبحث", "Search ideas")}"><span aria-hidden="true">${t("جرّب:", "Try:")}</span>${[
      ["شغل الزجاج اليدوي", "Hand-blown glass"],
      ["كنيسة تاريخية", "A historic church"],
      ["مكان ديني بالقدس", "A sacred place in Jerusalem"],
      ["سوق قديم", "An old market"],
    ]
      .map(([ar, en]) => {
        const query = t(ar, en);
        return `<button type="button" data-suggest="${esc(query)}">${esc(query)}</button>`;
      })
      .join("")}</div></div><div class="active-filters" id="activeFilters" hidden></div><div class="gallery-toolbar"><p id="count" role="status" aria-live="polite"></p><div class="gallery-view-options" role="group" aria-label="${t("طريقة عرض الأماكن", "Browse places as")}"><span class="view-label" aria-hidden="true">${t("اعرضها كـ", "View as")}</span><button type="button" data-act="gallery-view" data-mode="gallery" aria-controls="cards" aria-pressed="${galleryMode === "gallery"}"><span class="view-glyph glyph-gallery" aria-hidden="true"></span>${t("معرض الصور", "Photo gallery")}</button><button type="button" data-act="gallery-view" data-mode="notebook" aria-controls="cards" aria-pressed="${galleryMode === "notebook"}"><span class="view-glyph glyph-notebook" aria-hidden="true"></span>${t("دفتر الأماكن", "Field notes")}</button><button type="button" data-act="gallery-view" data-mode="index" aria-controls="cards" aria-pressed="${galleryMode === "index"}"><span class="view-glyph glyph-index" aria-hidden="true"></span>${t("الفهرس", "Index")}</button></div></div><div id="discovery-walk"></div><div class="editorial-gallery" id="cards" data-layout="${galleryMode}"></div></section>
    ${Tatreez.band()}
    <section id="cities" class="destinations-section chapter"><div class="wrap"><p class="eyebrow reveal">${t("مدن تُكتشف على مهل", "TAKE THE LONG WAY")}</p><div class="section-label reveal"><h2 class="section-title">${t("أربع مدن.<br>عوالم من الحكايات.", "Four cities.<br><em>Many worlds.</em>")}</h2><p>${t("تتغيّر المدينة، ويبقى فضول الاكتشاف. اتبع ما يلفتك من حارة إلى أخرى.", "A different rhythm in every city. Follow your curiosity from one street to the next.")}</p></div><div class="destination-story"><div class="destination-visual" aria-hidden="true">${cities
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
    // No city changes while the hero is out of sight.
    hero
      ?.querySelector(".hero-scenes")
      ?.classList.toggle("is-away", window.scrollY > hero.offsetHeight * 0.8);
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
    // A suggested search fills the field and asks for the meaning of the words.
    scope.addEventListener(
      "click",
      (event) => {
        const idea = event.target.closest("[data-suggest]"),
          field = scope.querySelector("#search"),
          meaning = scope.querySelector('input[name="search-mode"][value="meaning"]');
        if (!idea || !field || !meaning) return;
        meaning.checked = true;
        field.value = idea.dataset.suggest;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.focus({ preventScroll: true });
      },
      { signal: interactionController.signal },
    );
    setGalleryMode(galleryMode);
    playScenes(scope);
    typeIdeas(scope);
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
  /* The hero walks through the four cities by itself. The progress line under the
   * chosen city is a CSS animation, so hovering or focusing the hero simply pauses it,
   * and its end moves on to the next city. Choosing a city or pausing stops the walk. */
  function playScenes(scope) {
    const box = scope.querySelector(".hero-scenes"),
      hero = scope.querySelector(".cinema-hero"),
      pause = box?.querySelector(".scene-pause");
    if (!box || !hero || !pause) return;
    const signal = interactionController.signal,
      caption = hero.querySelector(".hero-caption");
    const setPlaying = (on) => {
      box.classList.toggle("is-playing", on);
      pause.setAttribute("aria-pressed", String(!on));
      pause.textContent = on ? pause.dataset.pause : pause.dataset.play;
      // A caption read aloud every seven seconds would talk over the page.
      caption?.setAttribute("aria-live", on ? "off" : "polite");
    };
    const hold = () =>
      box.classList.toggle(
        "is-held",
        document.hidden || hero.matches(":hover, :focus-within"),
      );
    pause.hidden = motion.matches;
    setPlaying(!motion.matches);
    pause.addEventListener("click", () => setPlaying(!box.classList.contains("is-playing")), { signal });
    box.addEventListener(
      "click",
      (event) => {
        if (event.target.closest('[data-act="hero-scene"]')) setPlaying(false);
      },
      { signal },
    );
    box.addEventListener(
      "animationend",
      (event) => {
        if (event.animationName !== "scene-progress" || !box.classList.contains("is-playing")) return;
        const options = Array.from(box.querySelectorAll('[data-act="hero-scene"]')),
          current = options.findIndex((o) => o.getAttribute("aria-pressed") === "true");
        selectScene(options[(current + 1) % options.length]);
      },
      { signal },
    );
    for (const type of ["pointerenter", "pointerleave", "focusin", "focusout"])
      hero.addEventListener(type, () => requestAnimationFrame(hold), { signal });
    document.addEventListener("visibilitychange", hold, { signal });
  }
  /* While the search field is empty and in view, its placeholder types out a few ideas, one after
   * another, so a visitor sees what can be asked. It stops for good once they focus the field. */
  function typeIdeas(scope) {
    const field = scope.querySelector("#search");
    if (!field || motion.matches || !("IntersectionObserver" in window)) return;
    const signal = interactionController.signal,
      resting = field.placeholder,
      ideas = [
        t("مكان ديني بالقدس", "A sacred place in Jerusalem"),
        t("شغل الزجاج اليدوي", "Hand-blown glass"),
        t("كنيسة تاريخية", "A historic church"),
        t("سوق قديم", "An old market"),
      ],
      wait = (ms) => new Promise((done) => setTimeout(done, ms));
    let seen = false,
      stopped = false;
    const stop = () => {
      stopped = true;
      field.placeholder = resting;
    };
    for (const type of ["focus", "pointerdown", "input"]) field.addEventListener(type, stop, { signal, once: true });
    signal.addEventListener("abort", () => (stopped = true));
    const watcher = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    watcher.observe(field);
    signal.addEventListener("abort", () => watcher.disconnect());
    (async () => {
      await wait(2500);
      for (let i = 0; !stopped; i = (i + 1) % ideas.length) {
        if (!seen || field.value || document.hidden) {
          await wait(800);
          continue;
        }
        const idea = ideas[i];
        for (let n = 1; n <= idea.length && !stopped; n++) {
          field.placeholder = idea.slice(0, n);
          await wait(70);
        }
        await wait(1900);
        for (let n = idea.length; n >= 0 && !stopped; n--) {
          field.placeholder = idea.slice(0, n);
          await wait(28);
        }
        await wait(400);
      }
      field.placeholder = resting;
    })();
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
    locale,
    languageName(code) {
      return Object.hasOwn(locales, code)
        ? new Intl.DisplayNames([locale()], { type: "language" }).of(code)
        : code;
    },
    searchTranslations(name) {
      const en = translations[name];
      return en ? [en, ...(extra[en] || [])] : [];
    },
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
      Number(value).toLocaleString(locale(), {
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
