// Seven-locale public tour copy. All examples are fictional and do not collect input.
const locales=['en','he','es','fr','de','it','pt'];
const rows=[
  [
    "nav",
    "App tour",
    "סיור באפליקציה",
    "Visita a la app",
    "Visite de l’app",
    "App-Rundgang",
    "Visita dell’app",
    "Visita à aplicação"
  ],
  [
    "kicker",
    "Explore before you sign in",
    "להכיר לפני שמתחברים",
    "Explora antes de entrar",
    "Explorez avant de vous connecter",
    "Vor der Anmeldung entdecken",
    "Esplora prima di accedere",
    "Explore antes de entrar"
  ],
  [
    "title",
    "See Mindful Path in action",
    "הצצה לתוך Mindful Path",
    "Descubre Mindful Path en acción",
    "Découvrez Mindful Path en action",
    "Mindful Path in Aktion erleben",
    "Scopri Mindful Path in azione",
    "Veja o Mindful Path em ação"
  ],
  [
    "lead",
    "Discover four real app screens and four hands-on examples. Explore how reflection, mood tracking, gentle practice and a guided path fit together, without creating an account or sharing personal details.",
    "הכירו ארבעה מסכים אמיתיים מתוך האפליקציה וארבע התנסויות. גלו כיצד התבוננות, מעקב מצב רוח, תרגול עדין ומסלול מודרך משתלבים, בלי לפתוח חשבון ובלי למסור פרטים אישיים.",
    "Descubre cuatro pantallas reales de la app y cuatro ejemplos prácticos. Explora la reflexión, el seguimiento del ánimo, la práctica suave y un camino guiado sin crear una cuenta ni compartir datos personales.",
    "Découvrez quatre écrans réels et quatre exemples pratiques. Explorez la réflexion, le suivi de l’humeur, la pratique douce et un parcours guidé sans créer de compte ni fournir de données personnelles.",
    "Entdecken Sie vier echte App-Ansichten und vier praktische Beispiele. Erkunden Sie Reflexion, Stimmungsverlauf, sanftes Üben und einen angeleiteten Pfad ohne Konto oder persönliche Angaben.",
    "Scopri quattro schermate reali e quattro esempi pratici. Esplora riflessione, monitoraggio dell’umore, pratica delicata e percorso guidato senza creare un account o fornire dati personali.",
    "Descubra quatro ecrãs reais e quatro exemplos práticos. Explore reflexão, registo do humor, prática suave e um percurso guiado sem criar uma conta ou partilhar dados pessoais."
  ],
  [
    "teaserTitle",
    "More than words. A look inside.",
    "יותר ממילים. הצצה אמיתית פנימה.",
    "Más que palabras. Una mirada al interior.",
    "Plus que des mots. Un aperçu de l’intérieur.",
    "Mehr als Worte. Ein Blick hinein.",
    "Più che parole. Uno sguardo all’interno.",
    "Mais do que palavras. Um olhar por dentro."
  ],
  [
    "teaser",
    "See how the real app looks on a phone, then explore a few sample activities. These demonstrations are separate from your personal account.",
    "ראו כיצד האפליקציה האמיתית נראית בטלפון, ולאחר מכן התנסו בכמה דוגמאות. ההדגמות נפרדות מהחשבון האישי שלכם.",
    "Mira la aplicación real en un teléfono y explora algunas actividades de ejemplo. Las demostraciones están separadas de tu cuenta personal.",
    "Découvrez l’application réelle sur un téléphone, puis explorez quelques activités d’exemple. Les démonstrations sont séparées de votre compte personnel.",
    "Sehen Sie die echte App auf einem Telefon und entdecken Sie Beispielaktivitäten. Die Demonstrationen sind von Ihrem persönlichen Konto getrennt.",
    "Guarda l’app reale su un telefono ed esplora alcune attività di esempio. Le dimostrazioni sono separate dal tuo account personale.",
    "Veja a aplicação real num telefone e explore algumas atividades de exemplo. As demonstrações são independentes da sua conta pessoal."
  ],
  [
    "explore",
    "Explore the app tour",
    "עברו לסיור באפליקציה",
    "Explorar la visita",
    "Explorer la visite",
    "App-Rundgang öffnen",
    "Esplora la visita",
    "Explore a visita"
  ],
  [
    "screens",
    "A glimpse of the real app",
    "היכרות עם המסכים האמיתיים",
    "Un vistazo a la app real",
    "Un aperçu de l’application réelle",
    "Ein Blick in die echte App",
    "Uno sguardo all’app reale",
    "Um olhar sobre a aplicação real"
  ],
  [
    "screenNote",
    "Screenshots from the actual compiled app, populated with fictional example records. Your own screens will depend on your account and available features.",
    "צילומים מתוך האפליקציה האמיתית שנבנתה מהקוד, עם רשומות דוגמה מלאכותיות. המסכים שלכם יהיו תלויים בחשבון ובתכונות הזמינות.",
    "Capturas de la aplicación compilada real con registros ficticios. Tus pantallas dependen de tu cuenta y las funciones disponibles.",
    "Captures de l’application compilée réelle avec des données fictives. Vos écrans dépendent de votre compte et des fonctions disponibles.",
    "Screenshots der tatsächlich kompilierten App mit fiktiven Beispieldaten. Ihre Ansichten hängen vom Konto und den verfügbaren Funktionen ab.",
    "Schermate dell’app realmente compilata con dati fittizi. Le tue schermate dipenderanno dall’account e dalle funzioni disponibili.",
    "Capturas da aplicação real compilada com registos fictícios. Os seus ecrãs dependem da conta e funcionalidades disponíveis."
  ],
  [
    "screenEnglish",
    "App screenshot in English · explanation in your selected language",
    "צילום האפליקציה באנגלית · ההסבר בשפה שבחרתם",
    "Captura en inglés · explicación en tu idioma",
    "Capture en anglais · explication dans votre langue",
    "App-Screenshot auf Englisch · Erklärung in Ihrer Sprache",
    "Schermata in inglese · spiegazione nella lingua scelta",
    "Captura em inglês · explicação no idioma selecionado"
  ],
  [
    "screenCaption",
    "Real app · synthetic example",
    "האפליקציה האמיתית · נתוני דוגמה",
    "App real · ejemplo ficticio",
    "Application réelle · exemple fictif",
    "Echte App · fiktives Beispiel",
    "App reale · esempio fittizio",
    "Aplicação real · exemplo fictício"
  ],
  [
    "homeTitle",
    "Your daily home",
    "מסך הבית היומי",
    "Tu inicio diario",
    "Votre accueil quotidien",
    "Ihre tägliche Startseite",
    "La tua pagina quotidiana",
    "A sua página diária"
  ],
  [
    "homeDesc",
    "Start with a daily check-in, a reflective conversation or one useful activity. The home screen brings these choices together.",
    "התחילו בבדיקה יומית, בשיחת התבוננות או בפעילות אחת שמתאימה לכם. מסך הבית מרכז את האפשרויות האלה.",
    "Empieza con un registro diario, una conversación reflexiva o una actividad útil. El inicio reúne estas opciones.",
    "Commencez par un bilan quotidien, une conversation réflexive ou une activité utile. L’accueil réunit ces choix.",
    "Beginnen Sie mit einem täglichen Check-in, einem Reflexionsgespräch oder einer hilfreichen Aktivität. Die Startseite vereint diese Möglichkeiten.",
    "Inizia con un check-in quotidiano, una conversazione riflessiva o un’attività utile. La schermata iniziale riunisce queste possibilità.",
    "Comece com um registo diário, uma conversa de reflexão ou uma atividade útil. A página inicial reúne estas opções."
  ],
  [
    "journalDesc",
    "Create and revisit journal records. The app offers different entry formats and a structured way to review thoughts and experiences.",
    "צרו רשומות יומן וחזרו אליהן. האפליקציה מציעה סוגי רשומות שונים ומסגרת מובנית להתבוננות במחשבות ובחוויות.",
    "Crea y revisa registros del diario. La app ofrece distintos formatos y una estructura para examinar pensamientos y experiencias.",
    "Créez et relisez vos entrées. L’application propose plusieurs formats et une structure pour examiner pensées et expériences.",
    "Erstellen und betrachten Sie Tagebucheinträge. Die App bietet unterschiedliche Formate und eine Struktur für Gedanken und Erfahrungen.",
    "Crea e rileggi le voci del diario. L’app offre vari formati e una struttura per esaminare pensieri ed esperienze.",
    "Crie e reveja registos do diário. A aplicação oferece formatos diferentes e uma estrutura para observar pensamentos e experiências."
  ],
  [
    "moodDesc",
    "View a summary of the mood and stress records you entered. The displayed example values come only from fictional records, not a real person.",
    "צפו בסיכום נתוני מצב הרוח והלחץ שהזנתם. הערכים המוצגים בדוגמה נובעים מרשומות מלאכותיות בלבד, ולא מאדם אמיתי.",
    "Consulta un resumen de tus registros de ánimo y estrés. Los valores del ejemplo proceden solo de registros ficticios.",
    "Consultez un résumé de vos données d’humeur et de stress. Les valeurs d’exemple proviennent uniquement de données fictives.",
    "Betrachten Sie eine Zusammenfassung Ihrer Stimmungs- und Stresseinträge. Die Beispielwerte stammen ausschließlich aus fiktiven Einträgen.",
    "Consulta un riepilogo dei tuoi dati di umore e stress. I valori di esempio provengono solo da dati fittizi.",
    "Veja um resumo dos registos de humor e stress. Os valores apresentados provêm apenas de registos fictícios."
  ],
  [
    "pathDesc",
    "Find your goals, progress and the seven-day starter path in one place. Choose the next activity that fits your needs.",
    "מצאו את המטרות, ההתקדמות ומסלול הפתיחה לשבעה ימים במקום אחד. בחרו פעילות המשך שמתאימה לכם.",
    "Encuentra tus objetivos, progreso y camino de siete días en un lugar. Elige la siguiente actividad que encaje contigo.",
    "Retrouvez objectifs, progression et parcours de sept jours au même endroit. Choisissez l’activité qui vous convient.",
    "Finden Sie Ziele, Fortschritt und den Sieben-Tage-Einstieg an einem Ort. Wählen Sie die nächste passende Aktivität.",
    "Trova obiettivi, progressi e percorso iniziale di sette giorni in un unico posto. Scegli l’attività successiva adatta a te.",
    "Encontre objetivos, progresso e percurso inicial de sete dias num só lugar. Escolha a próxima atividade adequada a si."
  ],
  [
    "demos",
    "Explore four experiences",
    "ארבע התנסויות להיכרות",
    "Explora cuatro experiencias",
    "Explorez quatre expériences",
    "Vier Erlebnisse entdecken",
    "Esplora quattro esperienze",
    "Explore quatro experiências"
  ],
  [
    "demoNote",
    "Open the examples below to explore at your own pace. No personal answers are requested, and the examples do not send or save your selections.",
    "פתחו את הדוגמאות הבאות בקצב שלכם. איננו מבקשים תשובות אישיות, והדוגמאות אינן שולחות או שומרות את הבחירות שלכם.",
    "Abre los ejemplos a tu ritmo. No se solicitan respuestas personales y los ejemplos no envían ni guardan tus elecciones.",
    "Ouvrez les exemples à votre rythme. Aucune réponse personnelle n’est demandée et les exemples n’envoient ni n’enregistrent vos choix.",
    "Öffnen Sie die Beispiele in Ihrem Tempo. Persönliche Antworten werden nicht erfragt, und Ihre Auswahl wird weder gesendet noch gespeichert.",
    "Apri gli esempi al tuo ritmo. Non sono richieste risposte personali e gli esempi non inviano né salvano le scelte.",
    "Abra os exemplos ao seu ritmo. Não são pedidas respostas pessoais e os exemplos não enviam nem guardam as escolhas."
  ],
  [
    "journalTitle",
    "1 · Explore a thought journal",
    "1 · היכרות עם יומן מחשבות",
    "1 · Explora un diario de pensamientos",
    "1 · Explorer un journal de pensées",
    "1 · Ein Gedankentagebuch entdecken",
    "1 · Esplora un diario dei pensieri",
    "1 · Explore um diário de pensamentos"
  ],
  [
    "journalLead",
    "Imagine a fictional everyday situation: someone receives feedback on a task. Open each part to see how a structured journal can separate the event, the first interpretation and a possible alternative.",
    "דמיינו מצב יומיומי בדיוני: אדם מקבל משוב על משימה. פתחו כל חלק כדי לראות כיצד יומן מובנה יכול להפריד בין האירוע, הפרשנות הראשונה ופרשנות חלופית אפשרית.",
    "Imagina una situación ficticia: alguien recibe comentarios sobre una tarea. Abre cada parte para distinguir el evento, la primera interpretación y una alternativa posible.",
    "Imaginez une situation fictive : une personne reçoit un retour sur une tâche. Ouvrez chaque partie pour distinguer l’événement, la première interprétation et une autre possibilité.",
    "Stellen Sie sich eine fiktive Situation vor: Jemand erhält Feedback zu einer Aufgabe. Öffnen Sie die Teile, um Ereignis, erste Deutung und eine mögliche Alternative zu unterscheiden.",
    "Immagina una situazione fittizia: qualcuno riceve un commento su un compito. Apri ogni parte per distinguere evento, prima interpretazione e possibile alternativa.",
    "Imagine uma situação fictícia: alguém recebe um comentário sobre uma tarefa. Abra cada parte para distinguir acontecimento, primeira interpretação e uma alternativa possível."
  ],
  [
    "event",
    "The event",
    "מה קרה?",
    "El evento",
    "L’événement",
    "Das Ereignis",
    "L’evento",
    "O acontecimento"
  ],
  [
    "eventText",
    "A colleague points out something that could be improved in a completed task.",
    "עמית מצביע על דבר שאפשר לשפר במשימה שהושלמה.",
    "Un compañero señala algo que podría mejorarse en una tarea terminada.",
    "Un collègue signale un point à améliorer dans une tâche terminée.",
    "Eine Kollegin oder ein Kollege nennt einen möglichen Verbesserungspunkt einer erledigten Aufgabe.",
    "Un collega segnala qualcosa che si potrebbe migliorare in un compito completato.",
    "Um colega aponta algo que poderia ser melhorado numa tarefa concluída."
  ],
  [
    "thoughtText",
    "The first thought might be: “I did everything wrong.” This is an interpretation, rather than a complete description of the event.",
    "המחשבה הראשונה עשויה להיות: ״עשיתי הכול לא נכון״. זו פרשנות, ולא תיאור מלא של מה שקרה.",
    "El primer pensamiento podría ser: «Lo hice todo mal». Es una interpretación, no una descripción completa del evento.",
    "La première pensée pourrait être : « J’ai tout raté ». C’est une interprétation, pas une description complète de l’événement.",
    "Der erste Gedanke könnte lauten: „Ich habe alles falsch gemacht.“ Das ist eine Deutung, keine vollständige Beschreibung des Ereignisses.",
    "Il primo pensiero potrebbe essere: «Ho sbagliato tutto». È un’interpretazione, non una descrizione completa dell’evento.",
    "O primeiro pensamento poderia ser: «Fiz tudo mal». É uma interpretação, não uma descrição completa do acontecimento."
  ],
  [
    "perspective",
    "A different perspective",
    "נקודת מבט נוספת",
    "Otra perspectiva",
    "Une autre perspective",
    "Eine andere Perspektive",
    "Un’altra prospettiva",
    "Outra perspetiva"
  ],
  [
    "perspectiveText",
    "“I can consider the feedback and also recognize what went well.” A balanced interpretation makes room for more than one possibility; it does not require ignoring difficulties.",
    "״אפשר לבחון את המשוב ולהכיר גם במה שהצליח״. פרשנות מאוזנת משאירה מקום ליותר מאפשרות אחת; היא אינה דורשת להתעלם מקשיים.",
    "«Puedo considerar el comentario y reconocer lo que salió bien». Una interpretación equilibrada admite más de una posibilidad sin ignorar las dificultades.",
    "« Je peux examiner le retour et reconnaître ce qui s’est bien passé. » Une interprétation équilibrée laisse plusieurs possibilités sans ignorer les difficultés.",
    "„Ich kann das Feedback berücksichtigen und anerkennen, was gut lief.“ Eine ausgewogene Deutung lässt mehrere Möglichkeiten zu, ohne Schwierigkeiten zu ignorieren.",
    "«Posso considerare il commento e riconoscere ciò che è andato bene.» Un’interpretazione equilibrata lascia più possibilità senza ignorare le difficoltà.",
    "«Posso considerar o comentário e reconhecer o que correu bem.» Uma interpretação equilibrada admite mais de uma possibilidade sem ignorar dificuldades."
  ],
  [
    "moodTitle",
    "2 · Read an example mood trend",
    "2 · קריאת מגמת מצב רוח לדוגמה",
    "2 · Lee una tendencia de ánimo de ejemplo",
    "2 · Lire un exemple de tendance d’humeur",
    "2 · Einen beispielhaften Stimmungsverlauf lesen",
    "2 · Leggi un andamento di umore d’esempio",
    "2 · Leia um exemplo de tendência de humor"
  ],
  [
    "moodLead",
    "These are fictional daily values on a scale from 1 to 5. Switch between sample periods and notice how the available entries change the picture. The numbers are not a diagnosis, goal or forecast.",
    "אלה ערכים יומיים בדיוניים בסולם 1 עד 5. עברו בין תקופות הדוגמה ושימו לב כיצד הרשומות הזמינות משנות את התמונה. המספרים אינם אבחנה, יעד או תחזית.",
    "Son valores diarios ficticios en una escala de 1 a 5. Cambia entre periodos y observa cómo las entradas cambian la imagen. No son diagnóstico, meta ni pronóstico.",
    "Ces valeurs quotidiennes fictives vont de 1 à 5. Passez d’une période à l’autre et observez comment les entrées changent l’image. Ce n’est ni un diagnostic, ni un objectif, ni une prévision.",
    "Dies sind fiktive Tageswerte auf einer Skala von 1 bis 5. Wechseln Sie zwischen Zeiträumen und beobachten Sie, wie Einträge das Bild verändern. Die Werte sind weder Diagnose noch Ziel oder Prognose.",
    "Sono valori giornalieri fittizi da 1 a 5. Passa tra periodi e osserva come le registrazioni cambiano il quadro. Non sono diagnosi, obiettivo o previsione.",
    "São valores diários fictícios de 1 a 5. Alterne entre períodos e observe como os registos alteram a imagem. Os números não são diagnóstico, objetivo ou previsão."
  ],
  [
    "week",
    "7 days",
    "7 ימים",
    "7 días",
    "7 jours",
    "7 Tage",
    "7 giorni",
    "7 dias"
  ],
  [
    "fortnight",
    "14 days",
    "14 ימים",
    "14 días",
    "14 jours",
    "14 Tage",
    "14 giorni",
    "14 dias"
  ],
  [
    "value",
    "Example mood",
    "מצב רוח לדוגמה",
    "Ánimo de ejemplo",
    "Humeur d’exemple",
    "Beispielstimmung",
    "Umore d’esempio",
    "Humor de exemplo"
  ],
  [
    "moodTakeaway",
    "Variation is part of this example. A trend describes the entries shown; it does not explain their cause or determine what a person should do.",
    "השונות היא חלק מהדוגמה. מגמה מתארת את הרשומות המוצגות; היא אינה מסבירה את סיבתן או קובעת כיצד אדם צריך לפעול.",
    "La variación forma parte del ejemplo. Una tendencia describe los registros; no explica su causa ni determina qué debe hacer una persona.",
    "La variation fait partie de l’exemple. Une tendance décrit les entrées ; elle n’en explique pas la cause ni ne prescrit une conduite.",
    "Schwankungen gehören zum Beispiel. Ein Verlauf beschreibt Einträge; er erklärt weder Ursachen noch bestimmt er, was jemand tun soll.",
    "La variazione fa parte dell’esempio. Un andamento descrive i dati; non ne spiega la causa né stabilisce cosa fare.",
    "A variação faz parte do exemplo. Uma tendência descreve os registos; não explica a causa nem determina o que alguém deve fazer."
  ],
  [
    "practiceTitle",
    "3 · A gentle moment of attention",
    "3 · רגע עדין של תשומת לב",
    "3 · Un momento suave de atención",
    "3 · Un instant doux d’attention",
    "3 · Ein sanfter Moment der Aufmerksamkeit",
    "3 · Un momento delicato di attenzione",
    "3 · Um momento suave de atenção"
  ],
  [
    "practiceLead",
    "If you would like to try a brief practice, open one step at a time. There is no timer or target. Keep breathing naturally and stop whenever you wish or if you feel uncomfortable.",
    "אם תרצו לנסות תרגול קצר, פתחו צעד אחד בכל פעם. אין שעון או יעד. המשיכו לנשום באופן טבעי והפסיקו מתי שתרצו או אם אינכם מרגישים בנוח.",
    "Si quieres probar una práctica breve, abre un paso cada vez. No hay temporizador ni objetivo. Respira de forma natural y para cuando quieras o si sientes incomodidad.",
    "Si vous souhaitez essayer une courte pratique, ouvrez une étape à la fois. Aucun chronomètre ni objectif. Respirez naturellement et arrêtez si vous le souhaitez ou êtes mal à l’aise.",
    "Wenn Sie kurz üben möchten, öffnen Sie einen Schritt nach dem anderen. Es gibt keine Zeitvorgabe oder Zielzahl. Atmen Sie natürlich und hören Sie jederzeit oder bei Unwohlsein auf.",
    "Se vuoi provare una breve pratica, apri un passo alla volta. Non ci sono timer né obiettivi. Respira naturalmente e fermati quando vuoi o se provi disagio.",
    "Se quiser experimentar uma prática breve, abra um passo de cada vez. Não há cronómetro nem objetivo. Respire naturalmente e pare sempre que quiser ou sentir desconforto."
  ],
  [
    "notice",
    "Notice where you are",
    "שימו לב למקום שבו אתם נמצאים",
    "Observa dónde estás",
    "Remarquez où vous êtes",
    "Nehmen Sie Ihre Umgebung wahr",
    "Nota dove sei",
    "Observe onde está"
  ],
  [
    "noticeText",
    "Choose a comfortable position. Notice the contact between your body and the chair or floor, without needing to change anything.",
    "בחרו תנוחה נוחה. שימו לב למגע הגוף עם הכיסא או הרצפה, בלי צורך לשנות דבר.",
    "Elige una postura cómoda. Observa el contacto del cuerpo con la silla o el suelo sin cambiar nada.",
    "Choisissez une position confortable. Remarquez le contact du corps avec la chaise ou le sol, sans rien devoir changer.",
    "Wählen Sie eine bequeme Haltung. Bemerken Sie den Kontakt zum Stuhl oder Boden, ohne etwas verändern zu müssen.",
    "Scegli una posizione comoda. Nota il contatto del corpo con la sedia o il pavimento senza cambiare nulla.",
    "Escolha uma posição confortável. Observe o contacto do corpo com a cadeira ou o chão sem precisar de mudar nada."
  ],
  [
    "breathing",
    "Observe your breathing",
    "התבוננו בנשימה",
    "Observa tu respiración",
    "Observez votre respiration",
    "Beobachten Sie Ihre Atmung",
    "Osserva il respiro",
    "Observe a respiração"
  ],
  [
    "breathingText",
    "If comfortable, notice a natural breath coming and going. There is no need to deepen, hold or control your breath.",
    "אם נוח לכם, שימו לב לנשימה טבעית שנכנסת ויוצאת. אין צורך להעמיק אותה, לעצור אותה או לשלוט בה.",
    "Si te resulta cómodo, observa una respiración natural. No hace falta profundizarla, retenerla ni controlarla.",
    "Si cela vous convient, remarquez une respiration naturelle. Nul besoin de l’approfondir, de la retenir ou de la contrôler.",
    "Wenn es angenehm ist, bemerken Sie einen natürlichen Atemzug. Sie müssen nicht tiefer atmen, den Atem anhalten oder kontrollieren.",
    "Se ti è comodo, nota un respiro naturale. Non serve approfondirlo, trattenerlo o controllarlo.",
    "Se for confortável, observe uma respiração natural. Não é preciso aprofundá-la, prendê-la ou controlá-la."
  ],
  [
    "return",
    "Return to the room",
    "חזרו לסביבה שלכם",
    "Vuelve a la habitación",
    "Revenez à la pièce",
    "Kehren Sie zur Umgebung zurück",
    "Torna all’ambiente",
    "Regresse ao ambiente"
  ],
  [
    "returnText",
    "Look around and notice one ordinary detail. End the practice when you choose, without evaluating how well you did.",
    "הביטו סביב ושימו לב לפרט רגיל אחד. סיימו את התרגול כשתבחרו, בלי להעריך עד כמה הצלחתם.",
    "Mira alrededor y observa un detalle corriente. Termina cuando quieras, sin evaluar cómo lo hiciste.",
    "Regardez autour de vous et remarquez un détail ordinaire. Terminez quand vous le souhaitez, sans évaluer votre réussite.",
    "Schauen Sie sich um und bemerken Sie ein gewöhnliches Detail. Beenden Sie die Übung, ohne Ihre Leistung zu bewerten.",
    "Guardati intorno e nota un dettaglio comune. Termina quando vuoi, senza valutare il risultato.",
    "Olhe à sua volta e observe um detalhe comum. Termine quando quiser, sem avaliar o desempenho."
  ],
  [
    "pathTitle",
    "4 · Explore the seven-day sequence",
    "4 · הכירו את רצף שבעת הימים",
    "4 · Explora la secuencia de siete días",
    "4 · Explorer les sept jours",
    "4 · Die sieben Tage entdecken",
    "4 · Esplora i sette giorni",
    "4 · Explore os sete dias"
  ],
  [
    "pathLead",
    "Open any day to read its theme. The actual starter path inside the app follows this ordered sequence, with activities guided by your chosen focus and available content.",
    "פתחו יום כלשהו וקראו על הנושא שלו. מסלול הפתיחה האמיתי באפליקציה עוקב אחר רצף זה, עם פעילויות מודרכות לפי המיקוד שבחרתם והתוכן הזמין.",
    "Abre un día para leer su tema. El camino real sigue esta secuencia ordenada, con actividades según tu enfoque y el contenido disponible.",
    "Ouvrez un jour pour lire son thème. Le parcours réel suit cette séquence, avec des activités guidées selon vos priorités et les contenus disponibles.",
    "Öffnen Sie einen Tag, um sein Thema zu lesen. Der echte Einstieg folgt dieser Reihenfolge mit Aktivitäten entsprechend dem gewählten Schwerpunkt und verfügbaren Inhalten.",
    "Apri un giorno per leggerne il tema. Il percorso reale segue questa sequenza, con attività guidate secondo il focus scelto e i contenuti disponibili.",
    "Abra um dia para ler o tema. O percurso real segue esta sequência, com atividades guiadas segundo o foco escolhido e os conteúdos disponíveis."
  ],
  [
    "dayDetail",
    "This preview explains the theme only; it does not start or complete the actual activity in your account.",
    "התצוגה מסבירה את נושא היום בלבד; היא אינה מתחילה או משלימה את הפעילות בחשבון שלכם.",
    "Esta vista explica el tema; no inicia ni completa la actividad real de tu cuenta.",
    "Cet aperçu explique le thème ; il ne lance ni ne termine l’activité réelle de votre compte.",
    "Diese Vorschau erklärt das Thema, startet oder beendet aber keine Aktivität im Konto.",
    "Questa anteprima spiega il tema; non avvia né completa l’attività reale nell’account.",
    "Esta pré-visualização explica o tema; não inicia nem conclui a atividade real na sua conta."
  ],
  [
    "noData",
    "No account needed for this tour. No personal answers, analytics calls, or AI requests are made by the examples. Normal website infrastructure may process technical request information.",
    "הסיור אינו דורש חשבון. הדוגמאות אינן מבקשות תשובות אישיות ואינן מפעילות קריאות אנליטיקה או AI. תשתית האתר הרגילה עשויה לעבד מידע טכני על הבקשות.",
    "La visita no requiere cuenta. Los ejemplos no solicitan respuestas ni realizan llamadas de analítica o IA. La infraestructura normal puede procesar información técnica de solicitudes.",
    "Aucun compte n’est nécessaire. Les exemples ne demandent pas de réponses et n’effectuent aucun appel d’analyse ou d’IA. L’infrastructure peut traiter des informations techniques de requêtes.",
    "Für den Rundgang ist kein Konto nötig. Die Beispiele erfragen keine persönlichen Antworten und rufen weder Analytics noch KI auf. Die normale Infrastruktur kann technische Anfragedaten verarbeiten.",
    "Non serve un account. Gli esempi non chiedono risposte personali né effettuano chiamate di analisi o IA. L’infrastruttura può trattare informazioni tecniche delle richieste.",
    "Não é necessária conta. Os exemplos não pedem respostas pessoais nem fazem chamadas de análise ou IA. A infraestrutura normal pode processar informações técnicas dos pedidos."
  ]
];
export const getTourCopy = lang => Object.fromEntries(rows.map(row=>[row[0],row[Math.max(0,locales.indexOf(lang))+1]]));
export const TOUR_SCREENS=Object.freeze(['home','journal','mood','path']);
export const TOUR_ASSETS=Object.freeze(['en','he'].flatMap(lang=>TOUR_SCREENS.map(id=>'/art/tour/'+lang+'-'+id+'.jpg')));
