// Public introduction editorial copy. Every row covers the seven product locales.
// Feature routes are evidence for the copy, never public access grants.
const locales = ["en","he","es","fr","de","it","pt"];
const rows = [
  [
    "skip",
    "Skip to content",
    "דילוג לתוכן",
    "Saltar al contenido",
    "Aller au contenu",
    "Zum Inhalt springen",
    "Vai al contenuto",
    "Saltar para o conteúdo"
  ],
  [
    "nav",
    "Explore Mindful Path",
    "הכירו את Mindful Path",
    "Explora Mindful Path",
    "Découvrir Mindful Path",
    "Mindful Path entdecken",
    "Scopri Mindful Path",
    "Explore o Mindful Path"
  ],
  [
    "language",
    "Language",
    "שפה",
    "Idioma",
    "Langue",
    "Sprache",
    "Lingua",
    "Idioma"
  ],
  [
    "open",
    "Open the app",
    "כניסה לאפליקציה",
    "Abrir la aplicación",
    "Ouvrir l’application",
    "App öffnen",
    "Apri l’app",
    "Abrir a aplicação"
  ],
  [
    "allTools",
    "Explore all the tools",
    "הכירו את כל הכלים",
    "Explora todas las herramientas",
    "Explorer tous les outils",
    "Alle Werkzeuge entdecken",
    "Esplora tutti gli strumenti",
    "Explore todas as ferramentas"
  ],
  [
    "pathNav",
    "Your seven-day path",
    "מסלול שבעת הימים",
    "Tu camino de siete días",
    "Votre parcours de sept jours",
    "Ihr Sieben-Tage-Pfad",
    "Il percorso di sette giorni",
    "O seu percurso de sete dias"
  ],
  [
    "trustNav",
    "Privacy & trust",
    "פרטיות ושקיפות",
    "Privacidad y confianza",
    "Confidentialité et confiance",
    "Datenschutz und Vertrauen",
    "Privacy e fiducia",
    "Privacidade e confiança"
  ],
  [
    "eyebrow",
    "A space for reflection and personal growth",
    "מרחב להתבוננות ולצמיחה אישית",
    "Un espacio de reflexión y crecimiento personal",
    "Un espace de réflexion et de développement personnel",
    "Raum für Reflexion und persönliche Entwicklung",
    "Uno spazio di riflessione e crescita personale",
    "Um espaço de reflexão e crescimento pessoal"
  ],
  [
    "heroA",
    "Get to know yourself.",
    "להכיר את עצמכם.",
    "Conócete mejor.",
    "Apprenez à mieux vous connaître.",
    "Lernen Sie sich besser kennen.",
    "Conosci meglio te stesso.",
    "Conheça-se melhor."
  ],
  [
    "heroB",
    "Grow at your own pace.",
    "להתקדם בקצב שלכם.",
    "Avanza a tu ritmo.",
    "Avancez à votre rythme.",
    "Gehen Sie in Ihrem eigenen Tempo voran.",
    "Avanza al tuo ritmo.",
    "Avance ao seu ritmo."
  ],
  [
    "heroLead",
    "Mindful Path brings together reflection, guided practice and CBT-informed self-help tools. Make space for your thoughts and emotions, discover practical ways to respond to everyday situations, and build a routine that fits your life.",
    "Mindful Path מחברת בין התבוננות במחשבות וברגשות, תרגול מודרך וכלים לעזרה עצמית בהשראת CBT. צרו מרחב לעצמכם, הכירו דרכים מעשיות להתמודדות עם מצבים יומיומיים ובנו שגרה שמתאימה לחיים שלכם.",
    "Mindful Path reúne la reflexión, la práctica guiada y herramientas de autoayuda inspiradas en la TCC. Haz espacio para tus pensamientos y emociones, descubre formas prácticas de responder a situaciones cotidianas y construye una rutina que encaje en tu vida.",
    "Mindful Path réunit réflexion, pratique guidée et outils d’auto-assistance inspirés des TCC. Accordez une place à vos pensées et émotions, découvrez des réponses pratiques aux situations du quotidien et construisez une routine adaptée à votre vie.",
    "Mindful Path verbindet Reflexion, angeleitete Praxis und KVT-orientierte Selbsthilfewerkzeuge. Geben Sie Gedanken und Gefühlen Raum, entdecken Sie praktische Reaktionen auf Alltagssituationen und entwickeln Sie eine passende Routine.",
    "Mindful Path unisce riflessione, pratica guidata e strumenti di auto-aiuto ispirati alla CBT. Fai spazio a pensieri ed emozioni, scopri modi pratici di affrontare le situazioni quotidiane e costruisci una routine adatta alla tua vita.",
    "Mindful Path reúne reflexão, prática guiada e ferramentas de autoajuda inspiradas na TCC. Dê espaço aos seus pensamentos e emoções, descubra formas práticas de responder a situações quotidianas e construa uma rotina adequada à sua vida."
  ],
  [
    "adult",
    "For adults 18+ · Self-help, not a substitute for professional care",
    "למבוגרים בני 18 ומעלה · עזרה עצמית, לא תחליף לטיפול מקצועי",
    "Para mayores de 18 años · Autoayuda, no sustituye la atención profesional",
    "Pour adultes dès 18 ans · Ne remplace pas les soins professionnels",
    "Ab 18 Jahren · Selbsthilfe, kein Ersatz für professionelle Versorgung",
    "Per adulti dai 18 anni · Non sostituisce l’assistenza professionale",
    "Para adultos a partir dos 18 anos · Não substitui cuidados profissionais"
  ],
  [
    "phoneTitle",
    "A moment for you",
    "רגע לעצמכם",
    "Un momento para ti",
    "Un moment pour vous",
    "Ein Moment für Sie",
    "Un momento per te",
    "Um momento para si"
  ],
  [
    "phoneSub",
    "What feels right today?",
    "מה מתאים לכם היום?",
    "¿Qué te apetece hoy?",
    "Qu’est-ce qui vous convient aujourd’hui ?",
    "Was passt heute zu Ihnen?",
    "Cosa fa per te oggi?",
    "O que faz sentido hoje?"
  ],
  [
    "daily",
    "Daily check-in",
    "בדיקה יומית",
    "Registro diario",
    "Bilan quotidien",
    "Täglicher Check-in",
    "Check-in quotidiano",
    "Registo diário"
  ],
  [
    "dailySub",
    "Reflect on your mood",
    "מתבוננים במצב הרוח",
    "Reflexiona sobre tu ánimo",
    "Observer votre humeur",
    "Stimmung reflektieren",
    "Rifletti sul tuo umore",
    "Reflita sobre o seu humor"
  ],
  [
    "phonePath",
    "My path",
    "המסלול שלי",
    "Mi camino",
    "Mon parcours",
    "Mein Weg",
    "Il mio percorso",
    "O meu percurso"
  ],
  [
    "dayOne",
    "Day 1 of 7",
    "יום 1 מתוך 7",
    "Día 1 de 7",
    "Jour 1 sur 7",
    "Tag 1 von 7",
    "Giorno 1 di 7",
    "Dia 1 de 7"
  ],
  [
    "weekly",
    "Weekly trend",
    "מגמה שבועית",
    "Tendencia semanal",
    "Tendance hebdomadaire",
    "Wochentrend",
    "Andamento settimanale",
    "Tendência semanal"
  ],
  [
    "smallStep",
    "One small step",
    "צעד קטן היום",
    "Un pequeño paso",
    "Un petit pas",
    "Ein kleiner Schritt",
    "Un piccolo passo",
    "Um pequeno passo"
  ],
  [
    "smallStepText",
    "Reflect, practise and track. At your own pace.",
    "התבוננות, תרגול ומעקב. בקצב שלכם.",
    "Reflexiona, practica y observa. A tu ritmo.",
    "Réfléchir, pratiquer, observer. À votre rythme.",
    "Reflektieren, üben und beobachten. In Ihrem Tempo.",
    "Rifletti, pratica e osserva. Al tuo ritmo.",
    "Reflita, pratique e observe. Ao seu ritmo."
  ],
  [
    "illustrative",
    "Illustrative interface · Sample data only",
    "המחשת ממשק · נתוני דוגמה בלבד",
    "Interfaz ilustrativa · Solo datos de ejemplo",
    "Interface illustrative · Données fictives",
    "Beispielansicht · Nur Beispieldaten",
    "Interfaccia illustrativa · Solo dati di esempio",
    "Interface ilustrativa · Apenas dados de exemplo"
  ],
  [
    "sample",
    "Illustration only · Not actual user data or an expected outcome",
    "להמחשה בלבד · לא נתוני משתמש אמיתי או תוצאה צפויה",
    "Solo ilustración · No son datos reales ni resultados esperados",
    "Illustration uniquement · Ni données réelles ni résultat attendu",
    "Nur zur Illustration · Keine echten Nutzerdaten oder erwarteten Ergebnisse",
    "Solo illustrazione · Non dati reali o risultati attesi",
    "Apenas ilustração · Não são dados reais nem resultados esperados"
  ],
  [
    "startHere",
    "Start where you are",
    "הדרך שלכם מתחילה כאן",
    "Empieza donde estás",
    "Commencez là où vous êtes",
    "Beginnen Sie dort, wo Sie stehen",
    "Inizia da dove sei",
    "Comece onde está"
  ],
  [
    "threeSteps",
    "Three steps for your daily routine",
    "שלושה צעדים שאפשר לשלב בשגרה",
    "Tres pasos para tu rutina diaria",
    "Trois étapes pour votre quotidien",
    "Drei Schritte für Ihren Alltag",
    "Tre passi per la tua routine",
    "Três passos para o seu dia a dia"
  ],
  [
    "reflect",
    "Reflect",
    "להתבונן",
    "Reflexiona",
    "Observer",
    "Reflektieren",
    "Rifletti",
    "Refletir"
  ],
  [
    "reflectSub",
    "Notice your emotions",
    "להקשיב לרגשות",
    "Observa tus emociones",
    "Identifier vos émotions",
    "Gefühle wahrnehmen",
    "Osserva le emozioni",
    "Observe as suas emoções"
  ],
  [
    "practise",
    "Practise",
    "לתרגל",
    "Practica",
    "Pratiquer",
    "Üben",
    "Pratica",
    "Praticar"
  ],
  [
    "practiseSub",
    "Choose a useful tool",
    "לבחור כלי מתאים",
    "Elige una herramienta",
    "Choisir un outil",
    "Ein Werkzeug auswählen",
    "Scegli uno strumento",
    "Escolha uma ferramenta"
  ],
  [
    "track",
    "Track",
    "לעקוב",
    "Observa",
    "Suivre",
    "Beobachten",
    "Osserva",
    "Acompanhar"
  ],
  [
    "trackSub",
    "See what changes",
    "לראות מה משתנה",
    "Observa qué cambia",
    "Observer ce qui change",
    "Veränderungen erkennen",
    "Nota cosa cambia",
    "Veja o que muda"
  ],
  [
    "purposeKicker",
    "Everyday life",
    "הרגעים הקטנים של החיים",
    "La vida cotidiana",
    "La vie quotidienne",
    "Der Alltag",
    "La vita quotidiana",
    "O dia a dia"
  ],
  [
    "purposeTitle",
    "Make room for what matters.",
    "לפנות מקום למה שחשוב לכם.",
    "Haz espacio para lo que importa.",
    "Faites de la place à ce qui compte.",
    "Schaffen Sie Raum für das, was zählt.",
    "Fai spazio a ciò che conta.",
    "Dê espaço ao que importa."
  ],
  [
    "purposeLead",
    "A difficult conversation, a busy day or a recurring worry can leave us with more questions than answers. Mindful Path offers a structured place to notice what happened, explore your response and choose a manageable next step. You do not need to complete every activity; begin with the tool that feels relevant to you.",
    "שיחה מורכבת, יום עמוס או דאגה שחוזרת על עצמה יכולים להשאיר אותנו עם יותר שאלות מתשובות. Mindful Path מציעה מרחב מובנה להתבונן במה שקרה, לבחון את התגובה ולבחור צעד הבא שאפשר ליישם. אין צורך להשלים את כל הפעילויות; אפשר להתחיל בכלי שרלוונטי לכם היום.",
    "Una conversación difícil, un día ajetreado o una preocupación recurrente pueden dejarnos con más preguntas que respuestas. Mindful Path ofrece un espacio estructurado para observar lo sucedido, explorar tu reacción y elegir un siguiente paso manejable. No necesitas realizar todas las actividades; empieza con la herramienta que te resulte relevante.",
    "Une conversation difficile, une journée chargée ou une inquiétude récurrente peuvent laisser plus de questions que de réponses. Mindful Path propose un espace structuré pour observer la situation, examiner votre réaction et choisir une prochaine étape réalisable. Vous n’avez pas à tout faire ; commencez par l’outil qui vous convient.",
    "Ein schwieriges Gespräch, ein hektischer Tag oder wiederkehrende Sorgen können Fragen offenlassen. Mindful Path bietet einen strukturierten Raum, um das Geschehen zu betrachten, Ihre Reaktion zu erkunden und einen machbaren nächsten Schritt auszuwählen. Sie müssen nicht alle Aktivitäten durchführen; beginnen Sie mit einem passenden Werkzeug.",
    "Una conversazione difficile, una giornata intensa o una preoccupazione ricorrente possono lasciare più domande che risposte. Mindful Path offre uno spazio strutturato per osservare ciò che è accaduto, esplorare la propria risposta e scegliere un passo successivo realizzabile. Non serve completare tutte le attività; inizia dallo strumento più adatto a te.",
    "Uma conversa difícil, um dia atarefado ou uma preocupação recorrente podem deixar mais perguntas do que respostas. Mindful Path oferece um espaço estruturado para observar o que aconteceu, explorar a sua reação e escolher um próximo passo possível. Não precisa de completar todas as atividades; comece pela ferramenta que lhe faz sentido."
  ],
  [
    "cbtTitle",
    "Why CBT-informed tools?",
    "מדוע כלים בהשראת CBT?",
    "¿Por qué herramientas inspiradas en la TCC?",
    "Pourquoi des outils inspirés des TCC ?",
    "Warum KVT-orientierte Werkzeuge?",
    "Perché strumenti ispirati alla CBT?",
    "Porquê ferramentas inspiradas na TCC?"
  ],
  [
    "cbtText",
    "Cognitive behavioural therapy (CBT) explores relationships between thoughts, emotions and behaviour. The app draws on these ideas to offer prompts and structured self-help activities: notice a situation, consider another interpretation, and try a practical response. The tools are educational and reflective, not a course of clinical therapy.",
    "טיפול קוגניטיבי־התנהגותי (CBT) עוסק בקשרים בין מחשבות, רגשות והתנהגות. האפליקציה נעזרת בעקרונות אלה כדי להציע שאלות מנחות ופעילויות לעזרה עצמית: להבחין במצב, לבחון פרשנות נוספת ולנסות תגובה מעשית. אלה כלים ללמידה ולהתבוננות, לא תוכנית טיפול קלינית.",
    "La terapia cognitivo-conductual (TCC) explora las relaciones entre pensamientos, emociones y conducta. La aplicación se inspira en estas ideas y ofrece preguntas y actividades de autoayuda: observar una situación, considerar otra interpretación y ensayar una respuesta práctica. Son herramientas educativas y de reflexión, no un tratamiento clínico.",
    "Les thérapies cognitivo-comportementales (TCC) explorent les liens entre pensées, émotions et comportements. L’application s’inspire de ces principes pour proposer des questions et activités d’auto-assistance : observer une situation, envisager une autre interprétation et essayer une réponse concrète. Ce sont des outils éducatifs, pas une thérapie clinique.",
    "Die kognitive Verhaltenstherapie (KVT) betrachtet Zusammenhänge zwischen Gedanken, Gefühlen und Verhalten. Die App nutzt diese Ideen für Reflexionsfragen und strukturierte Selbsthilfe: eine Situation wahrnehmen, eine andere Deutung erwägen und eine praktische Reaktion ausprobieren. Die Werkzeuge dienen dem Lernen und der Reflexion, nicht einer klinischen Behandlung.",
    "La terapia cognitivo-comportamentale (CBT) esplora i legami tra pensieri, emozioni e comportamento. L’app si ispira a queste idee con domande e attività strutturate di auto-aiuto: osservare una situazione, considerare un’altra interpretazione e provare una risposta pratica. Sono strumenti educativi e di riflessione, non una terapia clinica.",
    "A terapia cognitivo-comportamental (TCC) explora as relações entre pensamentos, emoções e comportamento. A aplicação inspira-se nestas ideias com perguntas e atividades estruturadas de autoajuda: observar uma situação, considerar outra interpretação e experimentar uma resposta prática. São ferramentas educativas e de reflexão, não um tratamento clínico."
  ],
  [
    "toolKicker",
    "Your everyday toolkit",
    "עולם הכלים שלכם",
    "Tus herramientas cotidianas",
    "Vos outils au quotidien",
    "Ihre Werkzeuge für den Alltag",
    "I tuoi strumenti quotidiani",
    "As suas ferramentas do dia a dia"
  ],
  [
    "toolTitle",
    "Thought. Feeling. Action.",
    "מחשבה. רגש. פעולה.",
    "Pensamiento. Emoción. Acción.",
    "Pensée. Émotion. Action.",
    "Gedanke. Gefühl. Handlung.",
    "Pensiero. Emozione. Azione.",
    "Pensamento. Emoção. Ação."
  ],
  [
    "toolLead",
    "Explore complementary ways to reflect, practise and learn. Each tool has a different purpose, so you can choose according to the moment rather than follow a rigid routine.",
    "הכירו דרכים משלימות להתבונן, לתרגל וללמוד. לכל כלי מטרה שונה, כך שאפשר לבחור לפי הצורך והרגע, בלי להיצמד לשגרה נוקשה.",
    "Explora distintas formas de reflexionar, practicar y aprender. Cada herramienta tiene un propósito diferente para que puedas elegir según el momento, sin una rutina rígida.",
    "Découvrez des façons complémentaires de réfléchir, pratiquer et apprendre. Chaque outil répond à un besoin différent ; choisissez selon le moment plutôt que de suivre une routine rigide.",
    "Entdecken Sie verschiedene Möglichkeiten zum Reflektieren, Üben und Lernen. Jedes Werkzeug hat einen eigenen Zweck, damit Sie passend zum Moment statt nach einem starren Plan wählen können.",
    "Esplora modi complementari di riflettere, praticare e imparare. Ogni strumento ha uno scopo diverso, così puoi scegliere secondo il momento senza seguire una routine rigida.",
    "Explore formas complementares de refletir, praticar e aprender. Cada ferramenta tem uma finalidade diferente, para que possa escolher conforme o momento, sem uma rotina rígida."
  ],
  [
    "learn",
    "Learn more",
    "למידע נוסף",
    "Saber más",
    "En savoir plus",
    "Mehr erfahren",
    "Scopri di più",
    "Saber mais"
  ],
  [
    "detailTitle",
    "Explore the Mindful Path toolkit",
    "הכירו לעומק את הכלים של Mindful Path",
    "Explora las herramientas de Mindful Path",
    "Découvrez les outils de Mindful Path",
    "Entdecken Sie die Werkzeuge von Mindful Path",
    "Esplora gli strumenti di Mindful Path",
    "Explore as ferramentas do Mindful Path"
  ],
  [
    "detailLead",
    "Find out what each family of tools does, when you might use it and how it fits into your personal routine. The examples are illustrative; your experience depends on your choices, available content and the records you enter.",
    "גלו מה כל משפחת כלים מציעה, מתי היא עשויה להתאים וכיצד אפשר לשלב אותה בשגרה האישית. הדוגמאות נועדו להמחשה; החוויה שלכם תלויה בבחירות, בתוכן הזמין ובמידע שתזינו.",
    "Descubre qué ofrece cada familia de herramientas, cuándo usarla y cómo integrarla en tu rutina. Los ejemplos son ilustrativos; tu experiencia depende de tus elecciones, el contenido disponible y los datos que registres.",
    "Découvrez le rôle de chaque famille d’outils, quand l’utiliser et comment l’intégrer à votre routine. Les exemples sont illustratifs ; votre expérience dépend de vos choix, des contenus disponibles et de vos données.",
    "Erfahren Sie, was jede Werkzeuggruppe bietet, wann sie hilfreich sein kann und wie sie in Ihren Alltag passt. Die Beispiele dienen der Illustration; Ihre Erfahrung hängt von Ihren Entscheidungen, verfügbaren Inhalten und Einträgen ab.",
    "Scopri cosa offre ogni famiglia di strumenti, quando utilizzarla e come integrarla nella tua routine. Gli esempi sono illustrativi; la tua esperienza dipende da scelte, contenuti disponibili e dati inseriti.",
    "Descubra o que cada família de ferramentas oferece, quando utilizá-la e como integrá-la na sua rotina. Os exemplos são ilustrativos; a experiência depende das suas escolhas, conteúdos disponíveis e registos."
  ],
  [
    "inApp",
    "Available inside the app with an account",
    "בתוך האפליקציה, לאחר התחברות",
    "En la aplicación, con una cuenta",
    "Dans l’application, avec un compte",
    "In der App mit einem Konto",
    "Nell’app, con un account",
    "Na aplicação, com uma conta"
  ],
  [
    "premiumLabel",
    "Advanced views · Premium entitlement",
    "תצוגות מתקדמות · הרשאת Premium",
    "Vistas avanzadas · Acceso Premium",
    "Vues avancées · Accès Premium",
    "Erweiterte Ansichten · Premium-Berechtigung",
    "Viste avanzate · Accesso Premium",
    "Vistas avançadas · Acesso Premium"
  ],
  [
    "example",
    "An everyday example",
    "דוגמה מחיי היום־יום",
    "Un ejemplo cotidiano",
    "Un exemple du quotidien",
    "Ein Beispiel aus dem Alltag",
    "Un esempio quotidiano",
    "Um exemplo do dia a dia"
  ],
  [
    "firstThought",
    "First thought",
    "מחשבה ראשונה",
    "Primer pensamiento",
    "Première pensée",
    "Erster Gedanke",
    "Primo pensiero",
    "Primeiro pensamento"
  ],
  [
    "balanced",
    "More balanced thought",
    "מחשבה מאוזנת יותר",
    "Pensamiento más equilibrado",
    "Pensée plus équilibrée",
    "Ausgewogenerer Gedanke",
    "Pensiero più equilibrato",
    "Pensamento mais equilibrado"
  ],
  [
    "firstText",
    "One piece of feedback defines me.",
    "משוב אחד מגדיר אותי.",
    "Un comentario define quién soy.",
    "Un retour définit ma valeur.",
    "Eine Rückmeldung bestimmt meinen Wert.",
    "Un commento definisce chi sono.",
    "Um comentário define quem sou."
  ],
  [
    "balancedText",
    "I can learn from feedback without letting it define me.",
    "אפשר ללמוד מהמשוב, בלי להגדיר את עצמי לפיו.",
    "Puedo aprender del comentario sin dejar que me defina.",
    "Je peux apprendre de ce retour sans le laisser me définir.",
    "Ich kann aus Rückmeldungen lernen, ohne mich dadurch zu definieren.",
    "Posso imparare dal commento senza lasciare che mi definisca.",
    "Posso aprender com o comentário sem deixar que me defina."
  ],
  [
    "breathTitle",
    "A mindful moment",
    "רגע של קשיבות",
    "Un momento de atención",
    "Un instant de pleine conscience",
    "Ein achtsamer Moment",
    "Un momento di consapevolezza",
    "Um momento de atenção plena"
  ],
  [
    "breathText",
    "Notice your natural breathing rhythm",
    "התבוננות בקצב הנשימה הטבעי",
    "Observa el ritmo natural de tu respiración",
    "Observez votre rythme respiratoire naturel",
    "Den natürlichen Atemrhythmus wahrnehmen",
    "Osserva il ritmo naturale del respiro",
    "Observe o ritmo natural da respiração"
  ],
  [
    "chatUser",
    "I received feedback at work.",
    "קיבלתי משוב בעבודה.",
    "Recibí un comentario en el trabajo.",
    "J’ai reçu un retour au travail.",
    "Ich habe bei der Arbeit eine Rückmeldung erhalten.",
    "Ho ricevuto un commento al lavoro.",
    "Recebi um comentário no trabalho."
  ],
  [
    "chatReply",
    "What could you learn from it, alongside what you already did well?",
    "מה אפשר ללמוד ממנו, לצד מה שכבר עשיתם היטב?",
    "¿Qué puedes aprender, además de reconocer lo que ya hiciste bien?",
    "Que pourriez-vous en apprendre, tout en reconnaissant ce que vous avez bien fait ?",
    "Was können Sie daraus lernen und zugleich anerkennen, was bereits gut lief?",
    "Cosa puoi imparare, riconoscendo anche ciò che hai fatto bene?",
    "O que pode aprender, reconhecendo também o que já fez bem?"
  ],
  [
    "pathKicker",
    "A guided starter path",
    "מסלול פתיחה מודרך",
    "Un camino inicial guiado",
    "Un parcours de départ guidé",
    "Ein angeleiteter Einstieg",
    "Un percorso iniziale guidato",
    "Um percurso inicial guiado"
  ],
  [
    "pathTitle",
    "Seven days of getting to know yourself.",
    "שבעה ימים של היכרות עם עצמכם.",
    "Siete días para conocerte mejor.",
    "Sept jours pour mieux vous connaître.",
    "Sieben Tage, um sich besser kennenzulernen.",
    "Sette giorni per conoscerti meglio.",
    "Sete dias para se conhecer melhor."
  ],
  [
    "pathLead",
    "The seven-day starter path introduces a sequence of self-reflection topics. After choosing your focus, you work through guided activities and return to your saved progress. It is an introduction to skills you may continue to practise, not a promise of improvement in seven days.",
    "מסלול הפתיחה לשבעה ימים מציג רצף נושאים להתבוננות עצמית. לאחר בחירת תחומי המיקוד, מתקדמים בתרגילים מודרכים וחוזרים להתקדמות שנשמרה. זו היכרות עם מיומנויות שאפשר להמשיך לתרגל, ולא הבטחה לשיפור בתוך שבעה ימים.",
    "El camino inicial de siete días presenta una secuencia de temas de reflexión. Después de elegir tu enfoque, realizas actividades guiadas y puedes volver al progreso guardado. Es una introducción a habilidades que podrás seguir practicando, no una promesa de mejora en siete días.",
    "Le parcours de sept jours propose une suite de thèmes de réflexion. Après avoir choisi vos priorités, vous réalisez des activités guidées et retrouvez votre progression enregistrée. C’est une introduction à des compétences à continuer de pratiquer, pas une promesse d’amélioration en sept jours.",
    "Der Sieben-Tage-Pfad führt durch eine Reihe von Reflexionsthemen. Nach Auswahl Ihres Schwerpunkts bearbeiten Sie angeleitete Übungen und können zum gespeicherten Fortschritt zurückkehren. Er führt in weiter übbare Fähigkeiten ein, ohne eine Verbesserung in sieben Tagen zu versprechen.",
    "Il percorso di sette giorni propone una sequenza di temi di riflessione. Dopo aver scelto il tuo focus, svolgi attività guidate e ritrovi i progressi salvati. È un’introduzione a competenze da continuare a praticare, non una promessa di miglioramento in sette giorni.",
    "O percurso de sete dias apresenta uma sequência de temas de reflexão. Depois de escolher o foco, realiza atividades guiadas e pode retomar o progresso guardado. É uma introdução a competências que poderá continuar a praticar, não uma promessa de melhoria em sete dias."
  ],
  [
    "trustKicker",
    "What matters to us",
    "חשוב לנו שתדעו",
    "Lo que nos importa",
    "Ce qui compte pour nous",
    "Was uns wichtig ist",
    "Ciò che conta per noi",
    "O que nos importa"
  ],
  [
    "trustTitle",
    "Trust begins with clarity.",
    "אמון מתחיל בשקיפות.",
    "La confianza empieza con la claridad.",
    "La confiance commence par la transparence.",
    "Vertrauen beginnt mit Klarheit.",
    "La fiducia nasce dalla chiarezza.",
    "A confiança começa com transparência."
  ],
  [
    "trustLead",
    "Explore this introduction without creating an account or providing personal or emotional information. When you use the app, review how your information is processed before entering sensitive details. Our public privacy and deletion pages explain your choices and the limits of provider-side erasure.",
    "אפשר להכיר את האתר הזה בלי לפתוח חשבון ובלי למסור מידע אישי או רגשי. בעת השימוש באפליקציה, קראו כיצד המידע מעובד לפני הזנת פרטים רגישים. עמודי הפרטיות והמחיקה הציבוריים מפרטים את אפשרויותיכם ואת מגבלות המחיקה אצל הספק.",
    "Explora esta introducción sin crear una cuenta ni aportar información personal o emocional. Al usar la aplicación, consulta cómo se procesan los datos antes de introducir información sensible. Las páginas públicas de privacidad y eliminación explican tus opciones y los límites del borrado por el proveedor.",
    "Découvrez cette introduction sans créer de compte ni fournir d’informations personnelles ou émotionnelles. Dans l’application, lisez comment vos données sont traitées avant de saisir des détails sensibles. Nos pages publiques expliquent vos choix et les limites de l’effacement chez le prestataire.",
    "Entdecken Sie diese Einführung ohne Konto und ohne persönliche oder emotionale Angaben. Lesen Sie vor sensiblen Eingaben in der App, wie Ihre Daten verarbeitet werden. Unsere öffentlichen Datenschutz- und Löschseiten erklären Ihre Möglichkeiten und die Grenzen der Löschung beim Anbieter.",
    "Esplora questa introduzione senza creare un account né fornire informazioni personali o emotive. Prima di inserire dati sensibili nell’app, leggi come vengono trattati. Le pagine pubbliche sulla privacy e sulla cancellazione illustrano le tue scelte e i limiti della cancellazione presso il fornitore.",
    "Explore esta introdução sem criar uma conta nem fornecer informação pessoal ou emocional. Antes de introduzir dados sensíveis na aplicação, consulte como são tratados. As páginas públicas de privacidade e exclusão explicam as suas opções e os limites da exclusão pelo fornecedor."
  ],
  [
    "rightsTitle",
    "Privacy & user rights",
    "פרטיות וזכויות משתמש",
    "Privacidad y derechos",
    "Confidentialité et droits",
    "Datenschutz und Nutzerrechte",
    "Privacy e diritti",
    "Privacidade e direitos"
  ],
  [
    "rightsText",
    "Requests for erasure of provider-managed conversations, files and memories may require separate support steps. Complete removal of all provider copies is not confirmed.",
    "מחיקת שיחות, קבצים וזיכרונות המנוהלים אצל הספק עשויה לדרוש טיפול נפרד של התמיכה. מחיקה מלאה של כל עותקי הספק טרם אושרה.",
    "Eliminar conversaciones, archivos y memorias del proveedor puede requerir pasos separados con soporte. No se ha confirmado el borrado de todas las copias del proveedor.",
    "L’effacement des conversations, fichiers et mémoires du prestataire peut nécessiter des démarches distinctes auprès du support. L’effacement de toutes les copies n’est pas confirmé.",
    "Die Löschung von Gesprächen, Dateien und Erinnerungen beim Anbieter kann separate Supportschritte erfordern. Eine vollständige Löschung aller Anbieterkopien ist nicht bestätigt.",
    "La cancellazione di conversazioni, file e memorie del fornitore può richiedere passaggi distinti con l’assistenza. Non è confermata la rimozione di tutte le copie.",
    "A exclusão de conversas, ficheiros e memórias do fornecedor pode exigir etapas separadas com o suporte. A remoção de todas as cópias não está confirmada."
  ],
  [
    "responsible",
    "Responsible self-help",
    "עזרה עצמית אחראית",
    "Autoayuda responsable",
    "Auto-assistance responsable",
    "Verantwortungsvolle Selbsthilfe",
    "Auto-aiuto responsabile",
    "Autoajuda responsável"
  ],
  [
    "languagesTitle",
    "Seven supported languages",
    "גישה בשבע שפות",
    "Siete idiomas disponibles",
    "Sept langues disponibles",
    "Sieben verfügbare Sprachen",
    "Sette lingue disponibili",
    "Sete idiomas disponíveis"
  ],
  [
    "languagesText",
    "Choose the language that is most comfortable for you. The app and this introduction support English, Hebrew, Spanish, French, German, Italian and Portuguese.",
    "בחרו בשפה שנוחה לכם. האפליקציה ואתר ההיכרות תומכים באנגלית, עברית, ספרדית, צרפתית, גרמנית, איטלקית ופורטוגזית.",
    "Elige el idioma que te resulte más cómodo. La aplicación y esta introducción ofrecen inglés, hebreo, español, francés, alemán, italiano y portugués.",
    "Choisissez la langue qui vous convient. L’application et cette introduction sont disponibles en anglais, hébreu, espagnol, français, allemand, italien et portugais.",
    "Wählen Sie die passende Sprache. Die App und diese Einführung unterstützen Englisch, Hebräisch, Spanisch, Französisch, Deutsch, Italienisch und Portugiesisch.",
    "Scegli la lingua più comoda per te. L’app e questa introduzione supportano inglese, ebraico, spagnolo, francese, tedesco, italiano e portoghese.",
    "Escolha o idioma mais confortável para si. A aplicação e esta introdução estão disponíveis em inglês, hebraico, espanhol, francês, alemão, italiano e português."
  ],
  [
    "closing",
    "Your next step can be a small one.",
    "הצעד הבא שלכם יכול להיות קטן.",
    "Tu siguiente paso puede ser pequeño.",
    "Votre prochain pas peut être petit.",
    "Ihr nächster Schritt darf klein sein.",
    "Il tuo prossimo passo può essere piccolo.",
    "O seu próximo passo pode ser pequeno."
  ],
  [
    "closingText",
    "Explore the tools, read the information about the service and decide whether it is right for you. When you are ready, open the app to sign in or create an account.",
    "הכירו את הכלים, קראו על השירות והחליטו אם הוא מתאים לכם. כשתהיו מוכנים, תוכלו לפתוח את האפליקציה ולהתחבר או ליצור חשבון.",
    "Explora las herramientas, lee la información del servicio y decide si es adecuado para ti. Cuando estés listo, abre la aplicación para iniciar sesión o crear una cuenta.",
    "Explorez les outils, lisez les informations sur le service et décidez s’il vous convient. Lorsque vous serez prêt, ouvrez l’application pour vous connecter ou créer un compte.",
    "Entdecken Sie die Werkzeuge, lesen Sie die Informationen zum Dienst und entscheiden Sie, ob er zu Ihnen passt. Öffnen Sie die App, wenn Sie sich anmelden oder ein Konto erstellen möchten.",
    "Esplora gli strumenti, leggi le informazioni sul servizio e decidi se fa per te. Quando sei pronto, apri l’app per accedere o creare un account.",
    "Explore as ferramentas, leia a informação do serviço e decida se é adequado para si. Quando estiver preparado, abra a aplicação para entrar ou criar uma conta."
  ],
  [
    "pricingHeading",
    "Plans, with clarity",
    "מסלולים בשקיפות",
    "Planes con claridad",
    "Des offres transparentes",
    "Transparente Tarife",
    "Piani trasparenti",
    "Planos com transparência"
  ],
  [
    "pricingLink",
    "See full pricing and conditions",
    "לכל פרטי המחירים והתנאים",
    "Ver precios y condiciones completos",
    "Voir tous les tarifs et conditions",
    "Alle Preise und Bedingungen ansehen",
    "Vedi prezzi e condizioni completi",
    "Ver preços e condições completos"
  ],
  [
    "backHome",
    "Back to the introduction",
    "חזרה לעמוד ההיכרות",
    "Volver a la introducción",
    "Retour à l’introduction",
    "Zurück zur Einführung",
    "Torna all’introduzione",
    "Voltar à introdução"
  ],
  [
    "infoNav",
    "Information and support",
    "מידע ותמיכה",
    "Información y soporte",
    "Informations et assistance",
    "Informationen und Unterstützung",
    "Informazioni e assistenza",
    "Informação e suporte"
  ],
  [
    "day",
    "Day",
    "יום",
    "Día",
    "Jour",
    "Tag",
    "Giorno",
    "Dia"
  ],
  [
    "stepExample",
    "For example",
    "למשל",
    "Por ejemplo",
    "Par exemple",
    "Zum Beispiel",
    "Per esempio",
    "Por exemplo"
  ]
];
const dayRows = [
  [
    [
      "Thoughts & emotions",
      "מחשבות ורגשות",
      "Pensamientos y emociones",
      "Pensées et émotions",
      "Gedanken und Gefühle",
      "Pensieri ed emozioni",
      "Pensamentos e emoções"
    ],
    [
      "Explore how thoughts can influence your feelings.",
      "להכיר כיצד מחשבות עשויות להשפיע על רגשות.",
      "Explora cómo los pensamientos pueden influir en tus emociones.",
      "Explorer comment les pensées influencent les émotions.",
      "Erkunden, wie Gedanken Gefühle beeinflussen können.",
      "Esplora come i pensieri influenzano le emozioni.",
      "Explore como os pensamentos influenciam as emoções."
    ]
  ],
  [
    [
      "Automatic thoughts",
      "מחשבות אוטומטיות",
      "Pensamientos automáticos",
      "Pensées automatiques",
      "Automatische Gedanken",
      "Pensieri automatici",
      "Pensamentos automáticos"
    ],
    [
      "Notice the thoughts that arise in daily situations.",
      "להבחין במחשבות שעולות במצבים יומיומיים.",
      "Observa los pensamientos que surgen a diario.",
      "Observer les pensées qui surgissent au quotidien.",
      "Gedanken wahrnehmen, die im Alltag auftauchen.",
      "Osserva i pensieri che emergono ogni giorno.",
      "Observe os pensamentos que surgem no dia a dia."
    ]
  ],
  [
    [
      "Thinking patterns",
      "דפוסי חשיבה",
      "Patrones de pensamiento",
      "Schémas de pensée",
      "Denkmuster",
      "Schemi di pensiero",
      "Padrões de pensamento"
    ],
    [
      "Recognize a thinking pattern that may affect your mood.",
      "לזהות דפוס חשיבה שעשוי להשפיע על מצב הרוח.",
      "Reconoce un patrón que pueda influir en tu ánimo.",
      "Reconnaître un schéma qui peut influencer l’humeur.",
      "Ein Denkmuster erkennen, das die Stimmung beeinflussen kann.",
      "Riconosci uno schema che può influenzare l’umore.",
      "Reconheça um padrão que possa influenciar o humor."
    ]
  ],
  [
    [
      "A pause before reacting",
      "מרווח לפני תגובה",
      "Una pausa antes de reaccionar",
      "Une pause avant de réagir",
      "Eine Pause vor der Reaktion",
      "Una pausa prima di reagire",
      "Uma pausa antes de reagir"
    ],
    [
      "Explore the space between an event and your response.",
      "לתרגל יצירת מרווח בין אירוע לתגובה.",
      "Explora el espacio entre un evento y tu respuesta.",
      "Explorer l’espace entre un événement et votre réaction.",
      "Raum zwischen Ereignis und Reaktion erkunden.",
      "Esplora lo spazio tra un evento e la tua risposta.",
      "Explore o espaço entre um acontecimento e a resposta."
    ]
  ],
  [
    [
      "Balanced thoughts",
      "מחשבה מאוזנת",
      "Pensamientos equilibrados",
      "Pensées équilibrées",
      "Ausgewogene Gedanken",
      "Pensieri equilibrati",
      "Pensamentos equilibrados"
    ],
    [
      "Consider another realistic interpretation of a situation.",
      "לבחון פרשנות נוספת ומציאותית למצב.",
      "Considera otra interpretación realista.",
      "Envisager une autre interprétation réaliste.",
      "Eine weitere realistische Deutung erwägen.",
      "Considera un’altra interpretazione realistica.",
      "Considere outra interpretação realista."
    ]
  ],
  [
    [
      "Everyday practice",
      "תרגול בחיי היום־יום",
      "Práctica cotidiana",
      "Pratique au quotidien",
      "Alltagspraxis",
      "Pratica quotidiana",
      "Prática quotidiana"
    ],
    [
      "Try a different response in an everyday situation.",
      "לנסות תגובה אחרת במצב מחיי היום־יום.",
      "Prueba otra respuesta en una situación cotidiana.",
      "Essayer une autre réponse au quotidien.",
      "Eine andere Reaktion im Alltag ausprobieren.",
      "Prova una risposta diversa nella vita quotidiana.",
      "Experimente uma resposta diferente no dia a dia."
    ]
  ],
  [
    [
      "Review & next steps",
      "סיכום והמשך",
      "Revisión y próximos pasos",
      "Bilan et prochaines étapes",
      "Rückblick und nächste Schritte",
      "Riepilogo e prossimi passi",
      "Revisão e próximos passos"
    ],
    [
      "Review what you have practised and plan how to continue.",
      "לסכם את מה שתרגלתם ולתכנן את ההמשך.",
      "Revisa lo practicado y planifica cómo continuar.",
      "Revoir vos exercices et envisager la suite.",
      "Übungen reflektieren und die nächsten Schritte planen.",
      "Rivedi ciò che hai praticato e pianifica come continuare.",
      "Reveja o que praticou e planeie como continuar."
    ]
  ]
];
export const featureInventory = [
  {
    "id": "journal",
    "routes": [
      "Journal",
      "JournalDashboard"
    ],
    "icon": "book",
    "title": [
      "Thought journal",
      "יומן מחשבות",
      "Diario de pensamientos",
      "Journal de pensées",
      "Gedankentagebuch",
      "Diario dei pensieri",
      "Diário de pensamentos"
    ],
    "summary": [
      "An everyday situation can leave us with an automatic thought that affects how we feel. The structured journal helps you record an event, notice the thought and the emotions that followed, and explore a more balanced way of looking at it.",
      "אירוע יומיומי עשוי לעורר מחשבה אוטומטית המשפיעה על הרגשות. היומן המובנה מאפשר לתעד את האירוע, לזהות את המחשבה ואת הרגש שהתעורר ולבחון דרך נוספת ומאוזנת יותר להבנת המצב.",
      "Una situación cotidiana puede despertar un pensamiento automático que influye en tus emociones. El diario estructurado ayuda a registrar el evento, observar el pensamiento y las emociones posteriores y explorar una perspectiva más equilibrada.",
      "Une situation quotidienne peut susciter une pensée automatique qui influence vos émotions. Le journal structuré aide à noter l’événement, observer la pensée et les émotions qui suivent, puis explorer une autre perspective plus équilibrée.",
      "Eine Alltagssituation kann einen automatischen Gedanken auslösen, der Ihre Gefühle beeinflusst. Das strukturierte Tagebuch hilft, Ereignis, Gedanken und folgende Gefühle festzuhalten und eine ausgewogenere Sichtweise zu erkunden.",
      "Una situazione quotidiana può suscitare un pensiero automatico che influenza le emozioni. Il diario strutturato aiuta a registrare l’evento, notare il pensiero e le emozioni successive ed esplorare una prospettiva più equilibrata.",
      "Uma situação quotidiana pode despertar um pensamento automático que influencia as emoções. O diário estruturado ajuda a registar o acontecimento, observar o pensamento e as emoções e explorar uma perspetiva mais equilibrada."
    ],
    "detail": [
      "Rather than judging your first reaction, use the prompts to distinguish what happened from your interpretation. You can return to previous entries and explore recurring patterns. A balanced thought does not have to be positive: it should be realistic and leave room for uncertainty.",
      "במקום לשפוט את התגובה הראשונית, השאלות המנחות מסייעות להבחין בין מה שקרה לבין הפרשנות שלכם. ניתן לחזור לרשומות קודמות ולבחון דפוסים חוזרים. מחשבה מאוזנת אינה חייבת להיות חיובית; היא צריכה להיות מציאותית ולהותיר מקום לאי־ודאות.",
      "En lugar de juzgar tu primera reacción, distingue lo ocurrido de tu interpretación. Puedes volver a entradas anteriores y explorar patrones. Un pensamiento equilibrado no tiene que ser positivo: debe ser realista y admitir incertidumbre.",
      "Plutôt que juger votre première réaction, distinguez les faits de votre interprétation. Retrouvez les entrées précédentes et explorez les schémas récurrents. Une pensée équilibrée n’a pas à être positive : elle doit rester réaliste et laisser place à l’incertitude.",
      "Statt die erste Reaktion zu bewerten, unterscheiden Sie zwischen Ereignis und Deutung. Frühere Einträge können wieder aufgerufen und wiederkehrende Muster betrachtet werden. Ein ausgewogener Gedanke muss nicht positiv sein, sondern realistisch bleiben und Unsicherheit zulassen.",
      "Anziché giudicare la prima reazione, distingui ciò che è accaduto dalla tua interpretazione. Puoi tornare alle voci precedenti ed esplorare gli schemi ricorrenti. Un pensiero equilibrato non deve essere positivo, ma realistico e aperto all’incertezza.",
      "Em vez de julgar a primeira reação, distinga o que aconteceu da sua interpretação. Pode revisitar registos anteriores e explorar padrões. Um pensamento equilibrado não precisa de ser positivo: deve ser realista e admitir incerteza."
    ],
    "example": [
      "You receive critical feedback. Record the actual words, your immediate thought and a possible alternative interpretation.",
      "קיבלתם משוב ביקורתי. תעדו את הדברים שנאמרו, את המחשבה שעלתה ואת הפרשנות החלופית האפשרית.",
      "Recibes una crítica. Registra las palabras, tu pensamiento inicial y otra posible interpretación.",
      "Vous recevez un retour critique. Notez les mots, votre pensée immédiate et une autre interprétation possible.",
      "Sie erhalten kritische Rückmeldung. Notieren Sie Worte, ersten Gedanken und eine mögliche andere Deutung.",
      "Ricevi un feedback critico. Registra le parole, il pensiero immediato e una possibile interpretazione alternativa.",
      "Recebe uma crítica. Registe as palavras, o pensamento imediato e outra interpretação possível."
    ]
  },
  {
    "id": "mood",
    "routes": [
      "MoodTracker",
      "Progress"
    ],
    "icon": "heart",
    "title": [
      "Mood & emotions",
      "מצב רוח ורגשות",
      "Ánimo y emociones",
      "Humeur et émotions",
      "Stimmung und Gefühle",
      "Umore ed emozioni",
      "Humor e emoções"
    ],
    "summary": [
      "Our emotions change throughout the day and from one day to the next. Record your mood and energy, revisit your entries and look at trends over time. This can help you reflect on what is happening in your life without turning every feeling into a judgement.",
      "הרגשות משתנים לאורך היום ומיום ליום. תעדו מצב רוח ואנרגיה, חזרו לרשומות שלכם והביטו במגמות לאורך זמן. כך תוכלו להתבונן במה שקורה בחייכם בלי להפוך כל רגש לשיפוט.",
      "Las emociones cambian durante el día y de un día a otro. Registra el ánimo y la energía, revisa las entradas y observa tendencias. Así puedes reflexionar sobre lo que sucede sin convertir cada emoción en un juicio.",
      "Les émotions changent au fil des heures et des jours. Notez votre humeur et votre énergie, retrouvez vos entrées et observez les tendances. Vous pouvez ainsi réfléchir à ce qui se passe sans transformer chaque émotion en jugement.",
      "Gefühle verändern sich im Tagesverlauf und von Tag zu Tag. Erfassen Sie Stimmung und Energie, betrachten Sie Ihre Einträge und Trends. So können Sie über Ihr Leben nachdenken, ohne jedes Gefühl zu bewerten.",
      "Le emozioni cambiano durante il giorno e da un giorno all’altro. Registra umore ed energia, rivedi le voci e osserva gli andamenti. Puoi riflettere su ciò che accade senza trasformare ogni emozione in un giudizio.",
      "As emoções mudam durante o dia e de um dia para outro. Registe humor e energia, reveja os registos e observe tendências. Pode refletir sobre o que acontece sem transformar cada emoção num juízo."
    ],
    "detail": [
      "Choose how you feel and add the context you want to remember. The progress view groups the information you have entered across different periods. A trend is a description of your entries, not a measurement of mental illness or an explanation of its cause.",
      "בחרו כיצד אתם מרגישים והוסיפו את ההקשר שתרצו לזכור. תצוגת ההתקדמות מרכזת את המידע שהזנתם לפי תקופות שונות. מגמה מתארת את הרשומות שלכם, ואינה מדד למחלה נפשית או הסבר לסיבתה.",
      "Elige cómo te sientes y añade el contexto que quieras recordar. La vista de progreso agrupa tus datos por periodos. Una tendencia describe tus registros, no diagnostica una enfermedad ni explica su causa.",
      "Choisissez votre ressenti et ajoutez le contexte utile. La vue de progression regroupe vos entrées par période. Une tendance décrit vos données, pas une maladie mentale ni sa cause.",
      "Wählen Sie Ihr aktuelles Gefühl und fügen Sie passenden Kontext hinzu. Die Fortschrittsansicht gruppiert Ihre Einträge nach Zeiträumen. Ein Trend beschreibt Einträge, nicht eine psychische Erkrankung oder deren Ursache.",
      "Scegli come ti senti e aggiungi il contesto da ricordare. La vista dei progressi raggruppa i dati per periodo. Un andamento descrive le registrazioni, non misura una malattia mentale né la sua causa.",
      "Escolha como se sente e acrescente o contexto que deseja recordar. A vista de progresso agrupa os registos por período. Uma tendência descreve os registos, não uma doença mental nem a sua causa."
    ],
    "example": [
      "After several check-ins, look back at the week and consider which everyday contexts accompanied different moods.",
      "לאחר מספר דיווחים, הביטו בשבוע ובחנו אילו הקשרים יומיומיים ליוו מצבי רוח שונים.",
      "Tras varios registros, revisa la semana y los contextos que acompañaron distintos estados de ánimo.",
      "Après plusieurs bilans, relisez la semaine et les contextes associés à différentes humeurs.",
      "Betrachten Sie nach mehreren Einträgen die Woche und mögliche Alltagssituationen zu verschiedenen Stimmungen.",
      "Dopo diversi check-in, rivedi la settimana e i contesti associati agli umori.",
      "Depois de vários registos, observe a semana e os contextos que acompanharam diferentes humores."
    ]
  },
  {
    "id": "practice",
    "routes": [
      "Exercises",
      "ExerciseView"
    ],
    "icon": "wind",
    "title": [
      "Mindfulness & guided exercises",
      "קשיבות ותרגילים מודרכים",
      "Atención plena y ejercicios guiados",
      "Pleine conscience et exercices guidés",
      "Achtsamkeit und angeleitete Übungen",
      "Consapevolezza ed esercizi guidati",
      "Atenção plena e exercícios guiados"
    ],
    "summary": [
      "Choose a guided activity when you want a few moments to focus your attention. The exercise library includes self-help practices such as breathing and reflection. You can select something suited to your current needs, follow its instructions and return to it when useful.",
      "בחרו פעילות מודרכת כשאתם מעוניינים בכמה רגעים של תשומת לב לעצמכם. ספריית התרגילים כוללת כלי עזרה עצמית כגון נשימה והתבוננות. תוכלו לבחור פעילות בהתאם לצורך הנוכחי, לעקוב אחר ההנחיות ולחזור אליה כשמתאים.",
      "Elige una actividad guiada cuando quieras dedicar unos momentos a tu atención. La biblioteca incluye prácticas de autoayuda como respiración y reflexión. Selecciona una según tus necesidades, sigue las instrucciones y vuelve a ella cuando te resulte útil.",
      "Choisissez une activité guidée pour accorder quelques instants à votre attention. La bibliothèque propose des pratiques d’auto-assistance comme la respiration et la réflexion. Sélectionnez une activité adaptée, suivez ses consignes et revenez-y si utile.",
      "Wählen Sie eine angeleitete Aktivität, wenn Sie der Aufmerksamkeit einige Augenblicke widmen möchten. Die Bibliothek bietet Selbsthilfeübungen wie Atmung und Reflexion. Wählen Sie passend zu Ihrem Bedarf, folgen Sie den Hinweisen und kehren Sie bei Bedarf zurück.",
      "Scegli un’attività guidata quando vuoi dedicare qualche momento alla tua attenzione. La biblioteca comprende pratiche di auto-aiuto come respirazione e riflessione. Seleziona un’attività adatta, segui le istruzioni e riprendila quando utile.",
      "Escolha uma atividade guiada quando quiser dedicar alguns momentos à atenção. A biblioteca inclui práticas de autoajuda, como respiração e reflexão. Selecione uma adequada às suas necessidades, siga as instruções e volte quando for útil."
    ],
    "detail": [
      "Use the exercises at a comfortable pace. A mindful practice may simply invite you to notice sensations or breathing without trying to force a particular feeling. You are free to stop, choose something else or seek professional support if an exercise is uncomfortable.",
      "תרגלו בקצב נוח. תרגיל קשיבות עשוי להזמין אתכם להבחין בתחושות או בנשימה בלי לכפות תחושה מסוימת. אם תרגיל אינו נעים, אפשר להפסיק, לבחור פעילות אחרת או לפנות לתמיכה מקצועית.",
      "Practica a un ritmo cómodo. Una práctica de atención plena puede invitarte a observar sensaciones o la respiración sin forzar una emoción. Puedes parar, elegir otra actividad o buscar apoyo profesional si resulta incómoda.",
      "Pratiquez à votre rythme. La pleine conscience peut simplement inviter à observer sensations ou respiration sans forcer un ressenti. Vous pouvez arrêter, choisir un autre exercice ou demander un soutien professionnel si nécessaire.",
      "Üben Sie in einem angenehmen Tempo. Eine Achtsamkeitsübung kann dazu einladen, Empfindungen oder Atmung wahrzunehmen, ohne ein Gefühl zu erzwingen. Bei Unbehagen können Sie aufhören, wechseln oder professionelle Unterstützung suchen.",
      "Pratica a un ritmo confortevole. La consapevolezza può invitarti a notare sensazioni o respiro senza forzare un’emozione. Se un esercizio è scomodo, puoi fermarti, scegliere altro o cercare supporto professionale.",
      "Pratique a um ritmo confortável. A atenção plena pode convidar a observar sensações ou a respiração sem forçar um sentimento. Se sentir desconforto, pode parar, escolher outra atividade ou procurar apoio profissional."
    ],
    "example": [
      "Select an exercise that invites you to notice your breathing naturally, without needing to achieve a score.",
      "בחרו תרגיל המזמין לשים לב לנשימה הטבעית, בלי צורך להשיג ציון כלשהו.",
      "Elige un ejercicio que invite a observar la respiración natural, sin buscar una puntuación.",
      "Choisissez un exercice qui invite à observer la respiration naturelle, sans chercher un score.",
      "Wählen Sie eine Übung zur Wahrnehmung der natürlichen Atmung ohne Punktziel.",
      "Scegli un esercizio per notare il respiro naturale, senza punteggi da raggiungere.",
      "Escolha um exercício para observar a respiração natural, sem precisar de alcançar uma pontuação."
    ]
  },
  {
    "id": "ai",
    "routes": [
      "Chat",
      "Coach"
    ],
    "icon": "chat",
    "title": [
      "AI-assisted reflection",
      "התבוננות בסיוע AI",
      "Reflexión asistida por IA",
      "Réflexion assistée par IA",
      "KI-gestützte Reflexion",
      "Riflessione assistita dall’IA",
      "Reflexão com apoio de IA"
    ],
    "summary": [
      "Sometimes a question can help you explore a situation from a different perspective. AI-assisted conversations can offer prompts, suggest exercises and help organize your thoughts. The AI generates responses and can make mistakes; it is not a human therapist, clinical assessment or emergency service.",
      "לעיתים שאלה יכולה לעזור לבחון מצב מנקודת מבט אחרת. שיחות בסיוע AI יכולות להציע שאלות מנחות, תרגילים ולסייע בארגון מחשבות. התשובות נוצרות באמצעות AI ועלולות להיות שגויות; אין מדובר במטפל אנושי, באבחון קליני או בשירות חירום.",
      "A veces una pregunta ayuda a explorar una situación desde otra perspectiva. Las conversaciones con IA pueden ofrecer preguntas, sugerir ejercicios y ayudar a organizar pensamientos. La IA genera respuestas y puede equivocarse; no es un terapeuta humano, una evaluación clínica ni un servicio de emergencia.",
      "Parfois une question aide à explorer une situation autrement. Les échanges assistés par IA peuvent proposer des pistes, des exercices et aider à organiser vos pensées. L’IA génère des réponses et peut se tromper ; ce n’est ni un thérapeute humain, ni une évaluation clinique, ni un service d’urgence.",
      "Eine Frage kann helfen, eine Situation aus einer anderen Perspektive zu betrachten. KI-gestützte Gespräche können Reflexionsfragen und Übungen anbieten und Gedanken strukturieren. KI erzeugt Antworten und kann Fehler machen; sie ist kein menschlicher Therapeut, keine klinische Beurteilung und kein Notdienst.",
      "A volte una domanda aiuta a esplorare una situazione da un’altra prospettiva. Le conversazioni con IA possono offrire spunti, suggerire esercizi e organizzare i pensieri. L’IA genera risposte e può sbagliare; non è un terapeuta umano, una valutazione clinica o un servizio di emergenza.",
      "Por vezes, uma pergunta ajuda a explorar uma situação de outra perspetiva. As conversas com IA podem sugerir perguntas e exercícios e ajudar a organizar pensamentos. A IA gera respostas e pode errar; não é um terapeuta humano, uma avaliação clínica nem um serviço de emergência."
    ],
    "detail": [
      "Use a conversation to think through a situation or identify a possible next activity. Treat suggestions as possibilities, not authoritative instructions. Avoid relying on AI for urgent decisions, and read the privacy notice before sharing sensitive information. Feature availability may vary.",
      "אפשר להיעזר בשיחה כדי לחשוב על מצב או לזהות פעילות אפשרית להמשך. התייחסו להצעות כאל אפשרויות ולא כהנחיות מוסמכות. אין להסתמך על AI בהחלטות דחופות, ויש לקרוא את הודעת הפרטיות לפני שיתוף מידע רגיש. זמינות התכונה עשויה להשתנות.",
      "Usa la conversación para reflexionar sobre una situación o elegir una actividad. Considera las sugerencias como posibilidades, no instrucciones autorizadas. No dependas de la IA para decisiones urgentes y lee el aviso de privacidad antes de compartir datos sensibles. La disponibilidad puede variar.",
      "Utilisez un échange pour réfléchir à une situation ou choisir une activité. Considérez les suggestions comme des possibilités, pas des instructions faisant autorité. Ne vous fiez pas à l’IA pour les décisions urgentes et lisez la notice de confidentialité avant de partager des données sensibles. La disponibilité peut varier.",
      "Nutzen Sie Gespräche zur Reflexion oder Auswahl einer Aktivität. Verstehen Sie Vorschläge als Möglichkeiten, nicht als verbindliche Anweisungen. Verlassen Sie sich bei dringenden Entscheidungen nicht auf KI und lesen Sie vor sensiblen Angaben die Datenschutzhinweise. Die Verfügbarkeit kann variieren.",
      "Usa una conversazione per riflettere su una situazione o scegliere un’attività. Considera i suggerimenti possibilità, non istruzioni autorevoli. Non affidarti all’IA per decisioni urgenti e leggi l’informativa privacy prima di condividere dati sensibili. La disponibilità può variare.",
      "Use uma conversa para refletir sobre uma situação ou escolher uma atividade. Encare sugestões como possibilidades, não instruções autorizadas. Não dependa da IA para decisões urgentes e leia o aviso de privacidade antes de partilhar dados sensíveis. A disponibilidade pode variar."
    ],
    "example": [
      "Ask for questions to consider after a stressful everyday interaction, rather than asking the AI to determine a diagnosis.",
      "בקשו שאלות להתבוננות לאחר שיחה יומיומית מלחיצה, במקום לבקש מה־AI לקבוע אבחנה.",
      "Pide preguntas para reflexionar tras una interacción estresante, no un diagnóstico.",
      "Demandez des pistes de réflexion après un échange stressant, pas un diagnostic.",
      "Bitten Sie nach einer belastenden Begegnung um Reflexionsfragen, nicht um eine Diagnose.",
      "Chiedi domande di riflessione dopo un’interazione stressante, non una diagnosi.",
      "Peça perguntas para refletir após uma interação stressante, não um diagnóstico."
    ]
  },
  {
    "id": "goals",
    "routes": [
      "Goals",
      "GoalCoach"
    ],
    "icon": "target",
    "title": [
      "Personal goals & routines",
      "מטרות והרגלים אישיים",
      "Objetivos y rutinas personales",
      "Objectifs et routines personnels",
      "Persönliche Ziele und Routinen",
      "Obiettivi e routine personali",
      "Objetivos e rotinas pessoais"
    ],
    "summary": [
      "Turn a broad intention into a manageable action. Set a personal goal, review your progress and use reminders when they are available and appropriate. You can revise a goal as your circumstances change rather than treating an unfinished task as a failure.",
      "הפכו כוונה כללית לפעולה שאפשר לבצע. הגדירו יעד אישי, בחנו את ההתקדמות והיעזרו בתזכורות בהתאם לזמינותן ולצורך. אפשר לעדכן מטרה כשהנסיבות משתנות, במקום לראות במשימה שלא הושלמה כישלון.",
      "Convierte una intención amplia en una acción manejable. Define un objetivo personal, revisa tu progreso y utiliza recordatorios cuando estén disponibles. Puedes adaptar la meta a tus circunstancias sin considerar un paso pendiente como un fracaso.",
      "Transformez une intention générale en action réalisable. Fixez un objectif, observez votre progression et utilisez les rappels lorsqu’ils sont disponibles. Vous pouvez adapter l’objectif à votre situation sans considérer une tâche inachevée comme un échec.",
      "Machen Sie aus einer allgemeinen Absicht eine machbare Handlung. Setzen Sie ein persönliches Ziel, betrachten Sie den Fortschritt und nutzen Sie verfügbare Erinnerungen. Passen Sie das Ziel bei Änderungen an, statt Unerledigtes als Scheitern anzusehen.",
      "Trasforma un’intenzione generale in un’azione realizzabile. Imposta un obiettivo, rivedi i progressi e usa i promemoria se disponibili. Puoi adattare l’obiettivo alle circostanze senza considerare un compito incompleto un fallimento.",
      "Transforme uma intenção ampla numa ação possível. Defina um objetivo, reveja o progresso e use lembretes quando disponíveis. Pode adaptar o objetivo às circunstâncias sem considerar uma tarefa incompleta um fracasso."
    ],
    "detail": [
      "Use the goal area to describe an action and keep track of the steps you choose. The aim is to make your intentions concrete. Reminder delivery depends on settings, permissions and the available notification channels.",
      "השתמשו באזור המטרות לתיאור פעולה ולמעקב אחר הצעדים שבחרתם. המטרה היא להפוך כוונות למעשיות. מסירת תזכורות תלויה בהגדרות, בהרשאות ובערוצי ההתראה הזמינים.",
      "Describe una acción y sigue los pasos elegidos en el área de objetivos. La finalidad es concretar tus intenciones. La entrega de recordatorios depende de ajustes, permisos y canales disponibles.",
      "Décrivez une action et suivez les étapes choisies dans l’espace objectifs. Il s’agit de rendre vos intentions concrètes. La réception des rappels dépend des réglages, autorisations et canaux disponibles.",
      "Beschreiben Sie eine Handlung und verfolgen Sie gewählte Schritte im Zielbereich. So werden Absichten konkret. Erinnerungen hängen von Einstellungen, Berechtigungen und verfügbaren Kanälen ab.",
      "Descrivi un’azione e segui i passi scelti nell’area obiettivi. L’intento è rendere concrete le intenzioni. La consegna dei promemoria dipende da impostazioni, permessi e canali disponibili.",
      "Descreva uma ação e acompanhe os passos escolhidos na área de objetivos. A finalidade é concretizar intenções. A entrega de lembretes depende das definições, permissões e canais disponíveis."
    ],
    "example": [
      "Choose a small, specific action you want to practise this week and revisit it later.",
      "בחרו פעולה קטנה ומוגדרת שתרצו לתרגל השבוע וחזרו אליה בהמשך.",
      "Elige una acción pequeña y específica para practicar esta semana y revísala después.",
      "Choisissez une petite action précise à pratiquer cette semaine et revenez-y plus tard.",
      "Wählen Sie eine kleine konkrete Handlung für diese Woche und betrachten Sie sie später erneut.",
      "Scegli una piccola azione concreta da praticare questa settimana e rivedila in seguito.",
      "Escolha uma pequena ação concreta para praticar esta semana e reveja-a mais tarde."
    ]
  },
  {
    "id": "journeys",
    "routes": [
      "StarterPath",
      "Journeys",
      "MyPath"
    ],
    "icon": "route",
    "title": [
      "Guided paths & journeys",
      "מסלולים ומסעות מודרכים",
      "Caminos y recorridos guiados",
      "Parcours guidés",
      "Angeleitete Pfade und Reisen",
      "Percorsi guidati",
      "Percursos guiados"
    ],
    "summary": [
      "A structured sequence can make it easier to know what to explore next. Begin with the seven-day starter path or browse available personal journeys. Move through guided activities and return to your saved progress instead of having to choose every activity from scratch.",
      "רצף מובנה יכול לסייע בבחירת הצעד הבא. התחילו במסלול הפתיחה לשבעה ימים או עיינו במסעות האישיים הזמינים. התקדמו בפעילויות מודרכות וחזרו להתקדמות שנשמרה, במקום לבחור בכל פעם פעילות מהתחלה.",
      "Una secuencia estructurada ayuda a saber qué explorar después. Empieza con el camino de siete días o consulta los recorridos disponibles. Avanza con actividades guiadas y recupera tu progreso guardado sin tener que elegir cada actividad desde cero.",
      "Une séquence structurée peut faciliter le choix de la prochaine étape. Commencez par le parcours de sept jours ou explorez les parcours disponibles. Avancez avec des activités guidées et retrouvez la progression enregistrée sans repartir de zéro.",
      "Eine strukturierte Abfolge kann den nächsten Schritt erleichtern. Beginnen Sie mit dem Sieben-Tage-Pfad oder entdecken Sie verfügbare Reisen. Bearbeiten Sie angeleitete Aktivitäten und kehren Sie zum gespeicherten Fortschritt zurück, statt jedes Mal neu zu wählen.",
      "Una sequenza strutturata può aiutarti a scegliere il passo successivo. Inizia dal percorso di sette giorni o esplora quelli disponibili. Svolgi attività guidate e riprendi i progressi salvati senza scegliere ogni volta da zero.",
      "Uma sequência estruturada pode ajudar a escolher o próximo passo. Comece pelo percurso de sete dias ou explore os percursos disponíveis. Avance por atividades guiadas e retome o progresso guardado sem escolher sempre do início."
    ],
    "detail": [
      "The starter path has seven ordered themes, shown below on the home page. Other journeys use their own activities and progress records. A path is a framework for learning and practice, not a prescribed treatment schedule or a guarantee that a particular outcome will follow.",
      "מסלול הפתיחה כולל שבעה נושאים בסדר קבוע, המוצגים בעמוד הבית. למסעות אחרים פעילויות ורשומות התקדמות משלהם. המסלול הוא מסגרת ללמידה ולתרגול, לא לוח טיפול שנקבע מראש או הבטחה לתוצאה מסוימת.",
      "El camino inicial tiene siete temas ordenados, presentados en la página principal. Otros recorridos tienen sus actividades y registros. Un camino es una estructura de aprendizaje y práctica, no un tratamiento prescrito ni una garantía de resultados.",
      "Le parcours initial comporte sept thèmes ordonnés, présentés à l’accueil. Les autres parcours ont leurs activités et suivis. Un parcours est un cadre d’apprentissage et de pratique, pas un traitement prescrit ni une garantie de résultat.",
      "Der Einstieg umfasst sieben geordnete Themen auf der Startseite. Andere Reisen haben eigene Aktivitäten und Fortschrittseinträge. Ein Pfad dient Lernen und Übung, nicht einem verordneten Behandlungsplan oder einer Ergebnisgarantie.",
      "Il percorso iniziale comprende sette temi in ordine, presentati nella pagina iniziale. Gli altri percorsi hanno attività e registri propri. È una struttura di apprendimento e pratica, non un piano terapeutico prescritto né una garanzia di risultati.",
      "O percurso inicial tem sete temas ordenados, apresentados na página inicial. Outros percursos têm atividades e registos próprios. É uma estrutura de aprendizagem e prática, não um tratamento prescrito nem uma garantia de resultados."
    ],
    "example": [
      "Start with the relationship between thoughts and emotions, then follow the next theme when it is available.",
      "התחילו בקשר בין מחשבות לרגשות והמשיכו לנושא הבא כשהוא זמין.",
      "Empieza por la relación entre pensamientos y emociones y continúa con el siguiente tema cuando esté disponible.",
      "Commencez par le lien entre pensées et émotions, puis passez au thème suivant lorsqu’il est disponible.",
      "Beginnen Sie mit dem Zusammenhang zwischen Gedanken und Gefühlen und gehen Sie zum nächsten verfügbaren Thema.",
      "Inizia dal legame tra pensieri ed emozioni e continua con il tema successivo quando disponibile.",
      "Comece pela relação entre pensamentos e emoções e avance para o tema seguinte quando disponível."
    ]
  },
  {
    "id": "games",
    "routes": [
      "ExperientialGames"
    ],
    "icon": "game",
    "title": [
      "Experiential activities",
      "משחקים ופעילויות התנסותיות",
      "Actividades interactivas",
      "Activités interactives",
      "Erlebnisorientierte Aktivitäten",
      "Attività interattive",
      "Atividades interativas"
    ],
    "summary": [
      "Not every kind of learning needs to begin with reading. Explore interactive activities and games that offer a different way to engage with ideas, attention and reflection. Choose an available activity and practise at a pace that feels comfortable.",
      "לא כל למידה חייבת להתחיל בקריאה. הכירו משחקים ופעילויות אינטראקטיביות שמציעים דרך נוספת לפגוש רעיונות, תשומת לב והתבוננות. בחרו פעילות זמינה ותרגלו בקצב שנוח לכם.",
      "No todo aprendizaje debe comenzar leyendo. Explora actividades y juegos interactivos que ofrecen otra forma de trabajar ideas, atención y reflexión. Elige una actividad disponible y practica a un ritmo cómodo.",
      "Tout apprentissage ne commence pas nécessairement par la lecture. Explorez les jeux et activités interactives qui offrent une autre façon d’aborder les idées, l’attention et la réflexion. Choisissez une activité disponible à votre rythme.",
      "Lernen muss nicht immer mit Lesen beginnen. Entdecken Sie interaktive Aktivitäten und Spiele, die einen anderen Zugang zu Ideen, Aufmerksamkeit und Reflexion bieten. Wählen Sie eine verfügbare Aktivität in angenehmem Tempo.",
      "Non tutto l’apprendimento deve iniziare dalla lettura. Esplora attività e giochi interattivi che offrono un altro modo di affrontare idee, attenzione e riflessione. Scegli un’attività disponibile al tuo ritmo.",
      "Nem toda a aprendizagem precisa de começar pela leitura. Explore atividades e jogos interativos que oferecem outra forma de abordar ideias, atenção e reflexão. Escolha uma atividade disponível ao seu ritmo."
    ],
    "detail": [
      "The activities are a way to practise or explore concepts through interaction. Game progress and scores, where present, belong to the activity itself; they are not clinical scores or measures of ability.",
      "הפעילויות מאפשרות לתרגל או לחקור רעיונות באמצעות אינטראקציה. התקדמות וציונים במשחק, כאשר קיימים, שייכים לפעילות עצמה; הם אינם ציונים קליניים או מדדי יכולת.",
      "Las actividades permiten practicar o explorar conceptos de forma interactiva. Los resultados del juego, cuando existan, pertenecen a la actividad; no son puntuaciones clínicas ni medidas de capacidad.",
      "Les activités permettent de pratiquer ou explorer des notions de manière interactive. Les scores éventuels concernent le jeu, pas une mesure clinique ou une mesure de capacité.",
      "Die Aktivitäten dienen dem interaktiven Üben und Erkunden. Spielstände oder Punkte betreffen die Aktivität selbst; sie sind keine klinischen Werte oder Fähigkeitsmessungen.",
      "Le attività permettono di praticare o esplorare concetti interattivamente. I punteggi eventuali appartengono all’attività, non sono misure cliniche o di capacità.",
      "As atividades permitem praticar ou explorar conceitos através da interação. Pontuações, quando existentes, pertencem à atividade, não são medidas clínicas nem de capacidade."
    ],
    "example": [
      "Try an activity from the available collection when you prefer an interactive format.",
      "נסו פעילות מתוך האוסף הזמין כאשר מתאימה לכם צורת תרגול אינטראקטיבית.",
      "Prueba una actividad de la colección disponible cuando prefieras un formato interactivo.",
      "Essayez une activité de la collection disponible si vous préférez un format interactif.",
      "Probieren Sie eine verfügbare Aktivität, wenn Sie ein interaktives Format bevorzugen.",
      "Prova un’attività della raccolta disponibile se preferisci un formato interattivo.",
      "Experimente uma atividade da coleção disponível se preferir um formato interativo."
    ]
  },
  {
    "id": "videos",
    "routes": [
      "Videos",
      "VideoPlayer",
      "Playlists"
    ],
    "icon": "play",
    "title": [
      "Video library",
      "ספריית סרטונים",
      "Biblioteca de vídeos",
      "Bibliothèque de vidéos",
      "Videothek",
      "Biblioteca video",
      "Biblioteca de vídeos"
    ],
    "summary": [
      "See and hear ideas explained in a different format. Browse the available videos by topic, choose content for your own interests and return to it when useful. The video library complements written reflection and guided exercises.",
      "הכירו רעיונות באמצעות תוכן חזותי וקולי. עיינו בסרטונים הזמינים לפי נושא, בחרו תוכן שמתאים לתחומי העניין שלכם וחזרו אליו כשמתאים. ספריית הסרטונים משלימה את הכתיבה ואת התרגילים המודרכים.",
      "Descubre ideas en otro formato visual y sonoro. Explora los vídeos disponibles por tema, elige contenido según tus intereses y vuelve a él cuando sea útil. La biblioteca complementa la reflexión escrita y los ejercicios guiados.",
      "Découvrez des idées dans un format audiovisuel. Explorez les vidéos disponibles par thème, choisissez selon vos intérêts et revenez-y si utile. La bibliothèque complète la réflexion écrite et les exercices guidés.",
      "Entdecken Sie Ideen in einem audiovisuellen Format. Durchsuchen Sie verfügbare Videos nach Themen, wählen Sie passende Inhalte und kehren Sie bei Bedarf zurück. Die Videothek ergänzt schriftliche Reflexion und angeleitete Übungen.",
      "Scopri idee in un formato audiovisivo. Esplora i video disponibili per argomento, scegli secondo i tuoi interessi e rivedili quando utile. La biblioteca completa la riflessione scritta e gli esercizi guidati.",
      "Descubra ideias num formato audiovisual. Explore os vídeos disponíveis por tema, escolha conforme os seus interesses e volte quando útil. A biblioteca complementa a reflexão escrita e os exercícios guiados."
    ],
    "detail": [
      "Video availability and playback depend on the content library and connection. Use the titles and descriptions to choose what to watch, and use the app's available playback and playlist features rather than assuming every video will always be accessible.",
      "זמינות הסרטונים והפעלתם תלויות בספריית התוכן ובחיבור. היעזרו בכותרות ובתיאורים לבחירה, ובכלי ההפעלה ורשימות הצפייה הקיימים, בלי להניח שכל סרטון תמיד יהיה זמין.",
      "La disponibilidad y reproducción dependen del contenido y la conexión. Usa títulos y descripciones para elegir, y las funciones disponibles de reproducción y listas sin asumir acceso permanente a cada vídeo.",
      "La disponibilité et la lecture dépendent du contenu et de la connexion. Utilisez titres et descriptions, ainsi que les fonctions de lecture et listes disponibles, sans supposer un accès permanent à chaque vidéo.",
      "Verfügbarkeit und Wiedergabe hängen von Inhalten und Verbindung ab. Wählen Sie anhand von Titel und Beschreibung und nutzen Sie verfügbare Wiedergabe- und Listenfunktionen, ohne ständigen Zugriff vorauszusetzen.",
      "Disponibilità e riproduzione dipendono dai contenuti e dalla connessione. Usa titoli e descrizioni e le funzioni disponibili di riproduzione e playlist, senza presumere un accesso permanente a ogni video.",
      "Disponibilidade e reprodução dependem do conteúdo e da ligação. Use títulos e descrições e as funções disponíveis de reprodução e listas, sem pressupor acesso permanente a cada vídeo."
    ],
    "example": [
      "Choose a video related to a topic you want to understand and consider a question to reflect on afterwards.",
      "בחרו סרטון בנושא שתרצו להבין וחשבו על שאלה שתוכלו להתבונן בה לאחר הצפייה.",
      "Elige un vídeo de un tema que quieras entender y piensa en una pregunta para reflexionar después.",
      "Choisissez une vidéo sur un sujet à comprendre et une question à examiner ensuite.",
      "Wählen Sie ein Video zu einem Thema und eine anschließende Reflexionsfrage.",
      "Scegli un video su un argomento da capire e una domanda su cui riflettere dopo.",
      "Escolha um vídeo sobre um tema que deseja compreender e uma questão para refletir depois."
    ]
  },
  {
    "id": "resources",
    "routes": [
      "Resources"
    ],
    "icon": "library",
    "title": [
      "Knowledge & resources",
      "ידע ומשאבים",
      "Conocimiento y recursos",
      "Connaissances et ressources",
      "Wissen und Ressourcen",
      "Conoscenze e risorse",
      "Conhecimento e recursos"
    ],
    "summary": [
      "Learning more about a subject can help you decide which practical activity to try. The app includes a resource area with educational material and links organized by topics. Explore what is available and save useful resources to return to later.",
      "למידה על נושא יכולה לעזור לבחור פעילות מעשית. באפליקציה קיים אזור משאבים עם חומרי למידה וקישורים המאורגנים לפי נושאים. עיינו בתכנים הזמינים ושמרו משאבים שימושיים כדי לחזור אליהם בהמשך.",
      "Aprender sobre un tema puede ayudarte a decidir qué actividad probar. La aplicación incluye recursos educativos y enlaces organizados por temas. Explora lo disponible y guarda recursos útiles para consultarlos después.",
      "Mieux connaître un sujet peut aider à choisir une activité pratique. L’application comprend un espace de ressources éducatives et liens classés par thème. Explorez les contenus disponibles et enregistrez les ressources utiles pour plus tard.",
      "Mehr Wissen kann die Auswahl einer praktischen Aktivität erleichtern. Die App enthält Lernmaterialien und Links nach Themen geordnet. Erkunden Sie verfügbare Inhalte und speichern Sie nützliche Ressourcen für später.",
      "Imparare di più su un tema può aiutare a scegliere un’attività pratica. L’app include materiali educativi e collegamenti per argomento. Esplora i contenuti disponibili e salva risorse utili per consultarle in seguito.",
      "Aprender sobre um tema pode ajudar a escolher uma atividade prática. A aplicação inclui materiais educativos e ligações organizados por temas. Explore os conteúdos disponíveis e guarde recursos úteis para mais tarde."
    ],
    "detail": [
      "Read the description and source information before choosing a resource. Third-party material has its own scope and may have different availability or terms. Educational resources and the public introduction do not replace professional assessment or care.",
      "קראו את תיאור המשאב ואת פרטי המקור לפני הבחירה. לתוכן של צדדים שלישיים היקף, זמינות ותנאים משלו. חומרי למידה ואתר ההיכרות אינם תחליף להערכה או לטיפול מקצועי.",
      "Lee la descripción y la fuente antes de elegir un recurso. Los materiales de terceros tienen su propio alcance, disponibilidad y condiciones. Los recursos educativos no sustituyen la evaluación ni la atención profesional.",
      "Lisez la description et la source avant de choisir. Les contenus tiers ont leur propre portée, disponibilité et conditions. Les ressources éducatives ne remplacent pas une évaluation ou des soins professionnels.",
      "Lesen Sie Beschreibung und Quelle vor der Auswahl. Inhalte Dritter haben eigene Reichweite, Verfügbarkeit und Bedingungen. Lernmaterial ersetzt keine professionelle Beurteilung oder Versorgung.",
      "Leggi descrizione e fonte prima di scegliere. I materiali di terzi hanno ambito, disponibilità e condizioni propri. Le risorse educative non sostituiscono valutazione o assistenza professionale.",
      "Leia a descrição e a fonte antes de escolher. Os materiais de terceiros têm âmbito, disponibilidade e condições próprios. Os recursos educativos não substituem avaliação ou cuidados profissionais."
    ],
    "example": [
      "Browse a topic that interests you, read its description and bookmark an available resource.",
      "עיינו בנושא שמעניין אתכם, קראו את התיאור ושמרו משאב זמין.",
      "Explora un tema, lee su descripción y guarda un recurso disponible.",
      "Explorez un thème, lisez sa description et enregistrez une ressource disponible.",
      "Wählen Sie ein Thema, lesen Sie die Beschreibung und speichern Sie eine verfügbare Ressource.",
      "Esplora un tema, leggi la descrizione e salva una risorsa disponibile.",
      "Explore um tema, leia a descrição e guarde um recurso disponível."
    ]
  },
  {
    "id": "analytics",
    "routes": [
      "Progress",
      "AdvancedAnalytics"
    ],
    "icon": "chart",
    "premium": true,
    "title": [
      "Progress & advanced analytics",
      "התקדמות וניתוח מתקדם",
      "Progreso y análisis avanzado",
      "Progression et analyses avancées",
      "Fortschritt und erweiterte Analysen",
      "Progressi e analisi avanzate",
      "Progresso e análises avançadas"
    ],
    "summary": [
      "Bring your own records into view and explore mood, activity and goal progress. The app's advanced Premium views cover mood and energy trends, thought-pattern charts and exercise summaries. These visualizations depend on your entries and do not predict future results or establish a clinical assessment.",
      "רכזו את הרשומות שלכם ובחנו מצב רוח, פעילות והתקדמות במטרות. תצוגות Premium המתקדמות כוללות מגמות מצב רוח ואנרגיה, תרשימי דפוסי חשיבה וסיכומי תרגילים. ההמחשות תלויות במידע שהזנתם ואינן חוזות תוצאות עתידיות או מספקות הערכה קלינית.",
      "Consulta tus registros y explora el ánimo, actividad y objetivos. Las vistas avanzadas Premium incluyen tendencias de ánimo y energía, gráficos de pensamientos y resúmenes de ejercicios. Dependen de tus entradas y no predicen resultados ni constituyen una evaluación clínica.",
      "Retrouvez vos données et explorez humeur, activité et objectifs. Les vues Premium avancées présentent les tendances d’humeur et d’énergie, des graphiques de pensées et des résumés d’exercices. Elles dépendent de vos entrées et ne prédisent pas les résultats ni ne constituent une évaluation clinique.",
      "Betrachten Sie Ihre Einträge zu Stimmung, Aktivitäten und Zielen. Erweiterte Premium-Ansichten zeigen Stimmungs- und Energieverläufe, Denkmusterdiagramme und Übungsübersichten. Sie hängen von Einträgen ab, sagen keine Ergebnisse voraus und sind keine klinische Beurteilung.",
      "Consulta i tuoi registri ed esplora umore, attività e obiettivi. Le viste Premium avanzate mostrano andamenti di umore ed energia, grafici dei pensieri e riepiloghi degli esercizi. Dipendono dai dati inseriti e non prevedono risultati né costituiscono una valutazione clinica.",
      "Veja os seus registos e explore humor, atividade e objetivos. As vistas Premium avançadas apresentam tendências de humor e energia, gráficos de pensamentos e resumos de exercícios. Dependem dos registos e não preveem resultados nem constituem avaliação clínica."
    ],
    "detail": [
      "The standard progress area shows supported records, while access to the designated advanced Premium views requires the relevant entitlement. The monthly offer is described on the pricing page; purchases have not opened. A chart with sparse data may be incomplete, and an association does not establish a cause.",
      "אזור ההתקדמות מציג רשומות נתמכות, ואילו לתצוגות Premium המתקדמות נדרשת הרשאה מתאימה. הצעת המנוי החודשי מתוארת בעמוד המחירים; הרכישות עדיין לא נפתחו. תרשים שמבוסס על מעט נתונים עשוי להיות חלקי, וקשר בין נתונים אינו מוכיח סיבתיות.",
      "El área de progreso muestra los registros compatibles; las vistas Premium avanzadas requieren el acceso correspondiente. La oferta mensual figura en precios; las compras aún no están abiertas. Un gráfico con pocos datos puede ser incompleto y una asociación no demuestra causalidad.",
      "L’espace de progression affiche les données prises en charge ; les vues Premium avancées exigent l’accès correspondant. L’offre mensuelle est décrite dans les tarifs ; les achats ne sont pas encore ouverts. Un graphique avec peu de données peut être incomplet et une association ne prouve pas une cause.",
      "Der Fortschrittsbereich zeigt unterstützte Einträge; erweiterte Premium-Ansichten benötigen die entsprechende Berechtigung. Das Monatsangebot steht auf der Preisseite; Käufe sind noch nicht geöffnet. Wenige Daten können ein unvollständiges Diagramm ergeben, und ein Zusammenhang beweist keine Ursache.",
      "L’area progressi mostra i registri supportati; le viste Premium avanzate richiedono l’accesso corrispondente. L’offerta mensile è nella pagina prezzi; gli acquisti non sono ancora aperti. Un grafico con pochi dati può essere incompleto e un’associazione non dimostra una causa.",
      "A área de progresso apresenta os registos suportados; as vistas Premium avançadas exigem o acesso correspondente. A oferta mensal está na página de preços; as compras ainda não abriram. Um gráfico com poucos dados pode estar incompleto e uma associação não demonstra causa."
    ],
    "example": [
      "Compare your own entries across a week and use the chart as a starting point for questions, not conclusions about your health.",
      "השוו את הרשומות שלכם לאורך השבוע והשתמשו בתרשים כנקודת פתיחה לשאלות, לא כמסקנה על מצבכם הבריאותי.",
      "Compara tus registros de una semana y usa el gráfico para plantear preguntas, no conclusiones sobre tu salud.",
      "Comparez vos entrées d’une semaine et utilisez le graphique pour poser des questions, pas pour conclure sur votre santé.",
      "Vergleichen Sie Einträge über eine Woche und nutzen Sie das Diagramm als Anlass für Fragen, nicht für gesundheitliche Schlussfolgerungen.",
      "Confronta i tuoi registri settimanali e usa il grafico per formulare domande, non conclusioni sulla salute.",
      "Compare os registos ao longo da semana e use o gráfico como ponto de partida para perguntas, não conclusões sobre a saúde."
    ]
  }
];
export function getIntroductionCopy(language) {
  const index = Math.max(0, locales.indexOf(language));
  return {
    ...Object.fromEntries(rows.map(row => [row[0], row[index + 1]])),
    days: dayRows.map(row => ({ title: row[0][index], description: row[1][index] })),
    features: featureInventory.map(item => ({ ...item, title: item.title[index], summary: item.summary[index], detail: item.detail[index], example: item.example[index] })),
  };
}
