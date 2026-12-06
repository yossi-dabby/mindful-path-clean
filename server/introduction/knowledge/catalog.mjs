import a0 from './cbt-basics.mjs';
import a1 from './thoughts-feelings-actions.mjs';
import a2 from './automatic-thoughts.mjs';
import a3 from './thought-journal.mjs';
import a4 from './mood-tracking.mjs';
import a5 from './mindful-breathing.mjs';
import a6 from './ai-reflection.mjs';
import a7 from './seven-day-start.mjs';
// The full articles are deliberately available only in their complete languages.
// Do not fabricate translated article routes or hreflang links.
const locales=['en','he','es','fr','de','it','pt'];
const rows=[
["navTools", "Tools", "כלים", "Herramientas", "Outils", "Werkzeuge", "Strumenti", "Ferramentas"],
["navTour", "App tour", "סיור באפליקציה", "Visita", "Visite", "Rundgang", "Visita", "Visita"],
["navPath", "7-day path", "שבעת הימים", "7 días", "7 jours", "7 Tage", "7 giorni", "7 dias"],
["navKnowledge", "Knowledge", "מרכז הידע", "Artículos", "Articles", "Wissen", "Articoli", "Artigos"],
["navTrust", "Privacy", "פרטיות", "Privacidad", "Confidentialité", "Datenschutz", "Privacy", "Privacidade"],
  [
    "nav",
    "Knowledge center",
    "מרכז הידע",
    "Centro de conocimiento",
    "Centre de connaissances",
    "Wissenszentrum",
    "Centro di conoscenza",
    "Centro de conhecimento"
  ],
  [
    "kicker",
    "Learn at your own pace",
    "לומדים בקצב שלכם",
    "Aprende a tu ritmo",
    "Apprenez à votre rythme",
    "Lernen in Ihrem Tempo",
    "Impara al tuo ritmo",
    "Aprenda ao seu ritmo"
  ],
  [
    "title",
    "Knowledge for your everyday journey",
    "ידע שמלווה את הדרך שלכם",
    "Conocimiento para tu camino cotidiano",
    "Des connaissances pour votre quotidien",
    "Wissen für Ihren Alltag",
    "Conoscenze per il tuo percorso",
    "Conhecimento para o seu percurso"
  ],
  [
    "lead",
    "Explore eight original educational articles about CBT-informed self-help, reflection, mood tracking, mindfulness and the role of AI. Each article includes practical examples, limitations and links to reliable background sources.",
    "הכירו שמונה מאמרים חינוכיים מקוריים על עזרה עצמית בהשראת CBT, התבוננות, תיעוד מצב רוח, קשיבות ותפקיד ה־AI. בכל מאמר תמצאו דוגמאות מעשיות, הסבר על המגבלות וקישורים למקורות רקע אמינים.",
    "Explora ocho artículos educativos originales sobre autoayuda inspirada en la TCC, reflexión, seguimiento del ánimo, atención plena y el papel de la IA. Incluyen ejemplos prácticos, límites y fuentes de referencia.",
    "Découvrez huit articles éducatifs originaux sur l’auto-assistance inspirée des TCC, la réflexion, le suivi de l’humeur, la pleine conscience et le rôle de l’IA, avec exemples pratiques, limites et sources.",
    "Entdecken Sie acht eigene Lernartikel über KVT-orientierte Selbsthilfe, Reflexion, Stimmungserfassung, Achtsamkeit und die Rolle von KI, mit Beispielen, Grenzen und Hintergrundquellen.",
    "Scopri otto articoli educativi originali su auto-aiuto ispirato alla CBT, riflessione, monitoraggio dell’umore, consapevolezza e ruolo dell’IA, con esempi, limiti e fonti.",
    "Explore oito artigos educativos originais sobre autoajuda inspirada na TCC, reflexão, registo do humor, atenção plena e papel da IA, com exemplos, limites e fontes."
  ],
  [
    "teaserTitle",
    "Ideas to carry into your day",
    "רעיונות לקחת איתכם ליום־יום",
    "Ideas para tu día a día",
    "Des idées pour votre quotidien",
    "Ideen für Ihren Alltag",
    "Idee per la tua giornata",
    "Ideias para o seu dia a dia"
  ],
  [
    "teaser",
    "Understand the ideas behind the tools, explore everyday examples and decide what feels relevant to you. Our knowledge center is open to everyone, without an account.",
    "הכירו את הרעיונות שמאחורי הכלים, בחנו דוגמאות מחיי היום־יום ובחרו מה רלוונטי לכם. מרכז הידע פתוח לכולם, ללא צורך בחשבון.",
    "Comprende las ideas detrás de las herramientas, explora ejemplos cotidianos y decide qué te resulta relevante. El centro está abierto sin cuenta.",
    "Comprenez les idées derrière les outils, explorez des exemples et choisissez ce qui vous convient. Le centre est accessible sans compte.",
    "Verstehen Sie die Ideen hinter den Werkzeugen, betrachten Sie Alltagsbeispiele und wählen Sie Passendes aus. Das Wissenszentrum ist ohne Konto zugänglich.",
    "Comprendi le idee dietro gli strumenti, esplora esempi quotidiani e scegli ciò che ti interessa. Il centro è accessibile senza account.",
    "Compreenda as ideias por trás das ferramentas, explore exemplos quotidianos e escolha o que lhe faz sentido. O centro está aberto sem conta."
  ],
  [
    "all",
    "Explore all eight articles",
    "לכל שמונת המאמרים",
    "Explora los ocho artículos",
    "Explorer les huit articles",
    "Alle acht Artikel entdecken",
    "Esplora gli otto articoli",
    "Explore os oito artigos"
  ],
  [
    "featured",
    "Start with the basics",
    "מתחילים מהבסיס",
    "Empieza por lo esencial",
    "Commencer par les bases",
    "Mit den Grundlagen beginnen",
    "Inizia dalle basi",
    "Comece pelas bases"
  ],
  [
    "library",
    "The article library",
    "ספריית המאמרים",
    "Biblioteca de artículos",
    "Bibliothèque d’articles",
    "Artikelbibliothek",
    "Biblioteca degli articoli",
    "Biblioteca de artigos"
  ],
  [
    "topics",
    "Browse topics",
    "עיון לפי נושא",
    "Explora por tema",
    "Parcourir les thèmes",
    "Themen entdecken",
    "Esplora per argomento",
    "Explore por tema"
  ],
  [
    "cbt",
    "Understanding CBT",
    "היכרות עם CBT",
    "Entender la TCC",
    "Comprendre les TCC",
    "KVT verstehen",
    "Comprendere la CBT",
    "Compreender a TCC"
  ],
  [
    "practice",
    "Everyday practice",
    "תרגול יומיומי",
    "Práctica cotidiana",
    "Pratique quotidienne",
    "Alltagspraxis",
    "Pratica quotidiana",
    "Prática quotidiana"
  ],
  [
    "ai",
    "AI & responsibility",
    "AI ושימוש אחראי",
    "IA y responsabilidad",
    "IA et responsabilité",
    "KI und Verantwortung",
    "IA e responsabilità",
    "IA e responsabilidade"
  ],
  [
    "journey",
    "Your personal path",
    "המסלול האישי",
    "Tu camino personal",
    "Votre parcours personnel",
    "Ihr persönlicher Weg",
    "Il tuo percorso",
    "O seu percurso"
  ],
  [
    "read",
    "Read article",
    "לקריאת המאמר",
    "Leer artículo",
    "Lire l’article",
    "Artikel lesen",
    "Leggi l’articolo",
    "Ler artigo"
  ],
  [
    "minutes",
    "min read · estimated",
    "דקות קריאה · הערכה",
    "min de lectura · estimación",
    "min de lecture · estimation",
    "Min. Lesezeit · ca.",
    "min di lettura · stima",
    "min de leitura · estimativa"
  ],
  [
    "translation",
    "Full articles are currently available in English and Hebrew. The summaries below are in your selected language; the article links clearly identify the reading language.",
    "המאמרים המלאים זמינים בשלב זה בעברית ובאנגלית. התקצירים כאן בשפה שבחרתם, ושפת הקריאה מצוינת ליד כל קישור.",
    "Los artículos completos están disponibles por ahora en inglés y hebreo. Los resúmenes están en tu idioma y cada enlace identifica el idioma de lectura.",
    "Les articles complets sont actuellement disponibles en anglais et en hébreu. Les résumés sont dans votre langue et les liens indiquent la langue de lecture.",
    "Vollständige Artikel sind derzeit auf Englisch und Hebräisch verfügbar. Die Zusammenfassungen sind in Ihrer Sprache; die Links nennen die Lesesprache.",
    "Gli articoli completi sono per ora disponibili in inglese ed ebraico. I riassunti sono nella tua lingua e i link indicano la lingua di lettura.",
    "Os artigos completos estão disponíveis por agora em inglês e hebraico. Os resumos estão no idioma escolhido; os links indicam o idioma de leitura."
  ],
  [
    "english",
    "Read in English",
    "קריאה באנגלית",
    "Leer en inglés",
    "Lire en anglais",
    "Auf Englisch lesen",
    "Leggi in inglese",
    "Ler em inglês"
  ],
  [
    "hebrew",
    "Read in Hebrew",
    "קריאה בעברית",
    "Leer en hebreo",
    "Lire en hébreu",
    "Auf Hebräisch lesen",
    "Leggi in ebraico",
    "Ler em hebraico"
  ],
  [
    "editorial",
    "About these articles",
    "על המאמרים במרכז הידע",
    "Sobre estos artículos",
    "À propos de ces articles",
    "Über diese Artikel",
    "Informazioni sugli articoli",
    "Sobre estes artigos"
  ],
  [
    "editorialNote",
    "Educational content prepared for Mindful Path with AI assistance, drawing on the linked background sources. It is not independent clinical research, has not undergone independent clinical review, and does not establish this app’s effectiveness. Examples are fictional and are not personal advice. For individual assessment or care, consult a qualified professional.",
    "תוכן חינוכי שהוכן עבור Mindful Path בסיוע AI, על בסיס מקורות הרקע המקושרים. הוא אינו מחקר קליני עצמאי, לא עבר ביקורת קלינית בלתי תלויה ואינו מוכיח את יעילות האפליקציה. הדוגמאות בדיוניות ואינן ייעוץ אישי. להערכה או לטיפול פרטניים פנו לאיש מקצוע מוסמך.",
    "Contenido educativo preparado para Mindful Path con ayuda de IA y basado en las fuentes enlazadas. No es investigación clínica independiente ni ha pasado una revisión clínica independiente; no demuestra la eficacia de la app. Los ejemplos son ficticios, no asesoramiento personal. Consulta a un profesional cualificado para una evaluación o atención individual.",
    "Contenu éducatif préparé pour Mindful Path avec l’aide de l’IA à partir des sources liées. Il ne constitue pas une recherche clinique indépendante, n’a pas fait l’objet d’une expertise clinique indépendante et ne démontre pas l’efficacité de l’application. Les exemples sont fictifs et non des conseils personnels. Consultez un professionnel qualifié pour des soins individuels.",
    "Für Mindful Path mit KI-Unterstützung und verlinkten Hintergrundquellen erstellte Lerninhalte. Keine unabhängige klinische Forschung, keine unabhängige klinische Prüfung und kein Wirksamkeitsnachweis der App. Beispiele sind fiktiv und keine persönliche Beratung. Wenden Sie sich für individuelle Beurteilung oder Behandlung an Fachpersonal.",
    "Contenuti educativi preparati per Mindful Path con il supporto dell’IA e delle fonti collegate. Non sono ricerca clinica indipendente, non hanno ricevuto revisione clinica indipendente e non dimostrano l’efficacia dell’app. Gli esempi sono fittizi, non consigli personali. Consulta un professionista qualificato per valutazione o assistenza individuale.",
    "Conteúdo educativo preparado para Mindful Path com apoio de IA e fontes de referência ligadas. Não é investigação clínica independente, não passou por revisão clínica independente e não comprova a eficácia da aplicação. Os exemplos são fictícios, não aconselhamento pessoal. Consulte um profissional qualificado para avaliação ou cuidados individuais."
  ],
  [
    "prepared",
    "Prepared",
    "הוכן בתאריך",
    "Preparado",
    "Préparé",
    "Erstellt",
    "Preparato",
    "Preparado"
  ],
  [
    "contents",
    "In this article",
    "במאמר הזה",
    "En este artículo",
    "Dans cet article",
    "In diesem Artikel",
    "In questo articolo",
    "Neste artigo"
  ],
  [
    "example",
    "A fictional example",
    "דוגמה בדיונית",
    "Un ejemplo ficticio",
    "Un exemple fictif",
    "Ein fiktives Beispiel",
    "Un esempio fittizio",
    "Um exemplo fictício"
  ],
  [
    "takeaway",
    "An idea to take with you",
    "רעיון שכדאי לקחת איתכם",
    "Una idea para llevar contigo",
    "Une idée à retenir",
    "Ein Gedanke zum Mitnehmen",
    "Un’idea da portare con te",
    "Uma ideia para levar consigo"
  ],
  [
    "sources",
    "Background sources & further reading",
    "מקורות רקע וקריאה נוספת",
    "Fuentes y lecturas adicionales",
    "Sources et lectures complémentaires",
    "Hintergrundquellen und weitere Lektüre",
    "Fonti e approfondimenti",
    "Fontes e leitura complementar"
  ],
  [
    "sourceNote",
    "These links provide background on the general concepts. They do not endorse Mindful Path or validate its outcomes.",
    "הקישורים מספקים רקע על הרעיונות הכלליים. הם אינם מעידים על המלצה על Mindful Path או על אימות תוצאותיה.",
    "Estas fuentes explican conceptos generales. No avalan Mindful Path ni validan sus resultados.",
    "Ces liens éclairent les concepts généraux. Ils ne cautionnent pas Mindful Path et ne valident pas ses résultats.",
    "Diese Quellen erklären allgemeine Konzepte. Sie sind keine Empfehlung von Mindful Path oder Bestätigung seiner Ergebnisse.",
    "Le fonti spiegano concetti generali. Non raccomandano Mindful Path né ne convalidano i risultati.",
    "Estas fontes explicam conceitos gerais. Não recomendam o Mindful Path nem validam os seus resultados."
  ],
  [
    "tryTool",
    "Explore the related tool",
    "הכירו את הכלי המתאים",
    "Explora la herramienta relacionada",
    "Explorer l’outil associé",
    "Passendes Werkzeug entdecken",
    "Esplora lo strumento collegato",
    "Explore a ferramenta relacionada"
  ],
  [
    "tryDemo",
    "Explore a fictional example",
    "התנסו בדוגמה בדיונית",
    "Explora un ejemplo ficticio",
    "Explorer un exemple fictif",
    "Fiktives Beispiel entdecken",
    "Esplora un esempio fittizio",
    "Explore um exemplo fictício"
  ],
  [
    "related",
    "Continue exploring",
    "המשיכו לגלות",
    "Sigue explorando",
    "Poursuivre la découverte",
    "Weiter entdecken",
    "Continua a esplorare",
    "Continue a explorar"
  ],
  [
    "back",
    "Back to the knowledge center",
    "חזרה למרכז הידע",
    "Volver al centro",
    "Retour au centre de connaissances",
    "Zurück zum Wissenszentrum",
    "Torna al centro",
    "Voltar ao centro de conhecimento"
  ],
  [
    "contact",
    "Questions about educational content?",
    "שאלות על התוכן החינוכי?",
    "¿Preguntas sobre el contenido?",
    "Questions sur le contenu ?",
    "Fragen zu Lerninhalten?",
    "Domande sui contenuti?",
    "Questões sobre o conteúdo?"
  ]
];
const translatedSummaries={
  "cbt-basics": [
    [
      "¿Qué es la TCC y cómo se relaciona con la vida diaria?",
      "Una introducción a los pensamientos, emociones y acciones y a los límites de la autoayuda."
    ],
    [
      "Qu’est-ce que la TCC et comment l’aborder au quotidien ?",
      "Découvrez les liens entre pensées, émotions et actions et les limites de l’auto-assistance."
    ],
    [
      "Was ist KVT, und wie passen ihre Ideen in den Alltag?",
      "Ein Einstieg in Gedanken, Gefühle und Handlungen sowie die Grenzen der Selbsthilfe."
    ],
    [
      "Cos’è la CBT e come si collega alla vita quotidiana?",
      "Un’introduzione a pensieri, emozioni e azioni e ai limiti dell’auto-aiuto."
    ],
    [
      "O que é a TCC e como se relaciona com o quotidiano?",
      "Uma introdução a pensamentos, emoções e ações e aos limites da autoajuda."
    ]
  ],
  "thoughts-feelings-actions": [
    [
      "Pensamientos, emociones y acciones: sus conexiones",
      "Explora las relaciones entre interpretación, emoción y respuesta mediante un ejemplo ficticio."
    ],
    [
      "Pensées, émotions et actions : comprendre leurs liens",
      "Explorez les liens entre interprétation, ressenti et réaction avec un exemple fictif."
    ],
    [
      "Gedanken, Gefühle und Handlungen: Zusammenhänge erkennen",
      "Erkunden Sie anhand eines fiktiven Beispiels, wie Deutung, Gefühl und Reaktion zusammenwirken."
    ],
    [
      "Pensieri, emozioni e azioni: comprendere i legami",
      "Esplora i legami tra interpretazione, emozione e risposta con un esempio fittizio."
    ],
    [
      "Pensamentos, emoções e ações: compreender as ligações",
      "Explore relações entre interpretação, emoção e resposta com um exemplo fictício."
    ]
  ],
  "automatic-thoughts": [
    [
      "Pensamientos automáticos: observar la primera interpretación",
      "Aprende a distinguir una interpretación de los hechos sin forzar el pensamiento positivo."
    ],
    [
      "Pensées automatiques : observer la première interprétation",
      "Distinguez une interprétation des faits sans imposer une pensée positive."
    ],
    [
      "Automatische Gedanken: die erste Deutung wahrnehmen",
      "Unterscheiden Sie Deutung und Fakten, ohne positives Denken zu erzwingen."
    ],
    [
      "Pensieri automatici: notare la prima interpretazione",
      "Distingui interpretazione e fatti senza forzare pensieri positivi."
    ],
    [
      "Pensamentos automáticos: observar a primeira interpretação",
      "Distinga interpretação e factos sem forçar pensamentos positivos."
    ]
  ],
  "thought-journal": [
    [
      "Cómo empezar un diario de pensamientos",
      "Un ejemplo práctico de registro de un evento, su interpretación y una posible respuesta."
    ],
    [
      "Comment commencer un journal de pensées ?",
      "Un exemple pratique pour noter un événement, son interprétation et une réponse possible."
    ],
    [
      "Wie beginne ich ein Gedankentagebuch?",
      "Ein praktisches Beispiel zu einem Ereignis, seiner Deutung und einer möglichen Reaktion."
    ],
    [
      "Come iniziare un diario dei pensieri",
      "Un esempio pratico per registrare un evento, la sua interpretazione e una possibile risposta."
    ],
    [
      "Como iniciar um diário de pensamentos",
      "Um exemplo prático para registar um acontecimento, a sua interpretação e uma resposta possível."
    ]
  ],
  "mood-tracking": [
    [
      "Seguimiento del ánimo: registros útiles, no diagnósticos",
      "Cómo registrar el ánimo, leer tendencias y reconocer los límites de los datos."
    ],
    [
      "Suivi de l’humeur : des observations, pas des diagnostics",
      "Découvrez comment noter l’humeur, lire les tendances et reconnaître les limites des données."
    ],
    [
      "Stimmung erfassen: hilfreiche Einträge statt Diagnosen",
      "Stimmung dokumentieren, Trends lesen und Datengrenzen erkennen."
    ],
    [
      "Monitoraggio dell’umore: registrazioni, non diagnosi",
      "Come registrare l’umore, leggere gli andamenti e riconoscere i limiti dei dati."
    ],
    [
      "Registo do humor: observações, não diagnósticos",
      "Como registar o humor, ler tendências e reconhecer os limites dos dados."
    ]
  ],
  "mindful-breathing": [
    [
      "Un momento de atención plena y respiración",
      "Una introducción amable a la atención y a una práctica opcional sin objetivos de rendimiento."
    ],
    [
      "Un moment de pleine conscience et de respiration",
      "Une introduction douce à l’attention et à une pratique facultative sans objectif de performance."
    ],
    [
      "Ein achtsamer Moment: Aufmerksamkeit und Atmung",
      "Eine sanfte Einführung in Aufmerksamkeit und freiwillige Praxis ohne Leistungsziel."
    ],
    [
      "Un momento di consapevolezza e respiro",
      "Un’introduzione delicata all’attenzione e a una pratica facoltativa senza obiettivi di prestazione."
    ],
    [
      "Um momento de atenção plena e respiração",
      "Uma introdução suave à atenção e a uma prática opcional sem metas de desempenho."
    ]
  ],
  "ai-reflection": [
    [
      "Reflexión con IA: posibilidades y límites",
      "Cómo evaluar sugerencias, proteger tus datos y buscar apoyo humano cuando sea necesario."
    ],
    [
      "Réflexion avec l’IA : possibilités et limites",
      "Évaluer les suggestions, protéger ses données et demander une aide humaine si nécessaire."
    ],
    [
      "KI-gestützte Reflexion: Möglichkeiten und Grenzen",
      "Vorschläge bewerten, Daten schützen und bei Bedarf menschliche Hilfe suchen."
    ],
    [
      "Riflessione con l’IA: possibilità e limiti",
      "Valutare suggerimenti, proteggere i dati e cercare supporto umano quando necessario."
    ],
    [
      "Reflexão com IA: possibilidades e limites",
      "Avaliar sugestões, proteger os dados e procurar apoio humano quando necessário."
    ]
  ],
  "seven-day-start": [
    [
      "Siete días para conocer tus formas de responder",
      "Conoce los siete temas reales del camino inicial de Mindful Path y sus límites."
    ],
    [
      "Sept jours pour découvrir vos façons de réagir",
      "Découvrez les sept thèmes réels du parcours initial Mindful Path et ses limites."
    ],
    [
      "Sieben Tage, um eigene Reaktionen kennenzulernen",
      "Entdecken Sie die sieben tatsächlichen Themen des Mindful-Path-Einstiegs und seine Grenzen."
    ],
    [
      "Sette giorni per conoscere le tue risposte",
      "Scopri i sette temi reali del percorso iniziale Mindful Path e i suoi limiti."
    ],
    [
      "Sete dias para conhecer as suas respostas",
      "Conheça os sete temas reais do percurso inicial Mindful Path e os seus limites."
    ]
  ]
};
export const KNOWLEDGE_ARTICLES=Object.freeze([a0,a1,a2,a3,a4,a5,a6,a7]);
export const ARTICLE_LANGUAGES=Object.freeze(['en','he']);
export const KNOWLEDGE_PATHS=Object.freeze(['/knowledge',...KNOWLEDGE_ARTICLES.map(a=>'/knowledge/'+a.slug)]);
export const KNOWLEDGE_PREPARED_DATE='2026-12-06';
const byPath=new Map(KNOWLEDGE_ARTICLES.map(a=>['/knowledge/'+a.slug,a]));
const sources={
  "cbt": {
    "org": "NHS",
    "title": "Cognitive behavioural therapy (CBT)",
    "url": "https://www.nhs.uk/tests-and-treatments/cognitive-behavioural-therapy-cbt/"
  },
  "selfhelp": {
    "org": "NHS · Every Mind Matters",
    "title": "Self-help CBT techniques",
    "url": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/"
  },
  "reframe": {
    "org": "NHS · Every Mind Matters",
    "title": "Reframing unhelpful thoughts",
    "url": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/reframing-unhelpful-thoughts/"
  },
  "thoughtRecord": {
    "org": "NHS · Every Mind Matters",
    "title": "Thought record",
    "url": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/"
  },
  "stress": {
    "org": "NHS",
    "title": "Get help with stress",
    "url": "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/"
  },
  "change": {
    "org": "NHS · Every Mind Matters",
    "title": "How to deal with change and uncertainty",
    "url": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-deal-with-change/"
  },
  "habits": {
    "org": "NHS · Every Mind Matters",
    "title": "Staying on top of things",
    "url": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/staying-on-top-of-things/"
  },
  "mindfulness": {
    "org": "NIH · NCCIH",
    "title": "Meditation and Mindfulness: Effectiveness and Safety",
    "url": "https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety"
  },
  "relaxation": {
    "org": "NIH · NCCIH",
    "title": "Relaxation Techniques: What You Need To Know",
    "url": "https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know"
  },
  "stressGuide": {
    "org": "World Health Organization",
    "title": "Doing What Matters in Times of Stress: An Illustrated Guide",
    "url": "https://tdr.who.int/home/our-work/global-engagement/9789240003927"
  },
  "whoAI": {
    "org": "World Health Organization",
    "title": "WHO calls for safe and ethical AI for health",
    "url": "https://www.who.int/news/item/16-05-2023-who-calls-for-safe-and-ethical-ai-for-health"
  },
  "whoGuidance": {
    "org": "World Health Organization",
    "title": "Ethics and governance of artificial intelligence for health: Guidance on large multi-modal models",
    "url": "https://www.who.int/publications-detail-redirect/9789240084759"
  }
};
export const getKnowledgeCopy=lang=>Object.fromEntries(rows.map(row=>[row[0],row[Math.max(0,locales.indexOf(lang))+1]]));
export const isKnowledgePath=path=>KNOWLEDGE_PATHS.includes(path);
export const isArticlePath=path=>byPath.has(path);
export const articleLanguage=lang=>ARTICLE_LANGUAGES.includes(lang)?lang:'en';
export const getArticle=(path,lang)=>{const a=byPath.get(path);if(!a)return null;const language=articleLanguage(lang);return {...a[language],language,slug:a.slug,category:a.category,feature:a.feature,demo:a.demo,sources:a.sourceIds.map(id=>sources[id])};};
export const articleWords=article=>[article.lead,...article.sections.flat(),article.exampleTitle,article.example,article.takeaway].join(' ').trim().split(/\s+/u).length;
export const articleMinutes=article=>Math.max(1,Math.ceil(articleWords(article)/170));
export function getKnowledgeCards(lang){return KNOWLEDGE_ARTICLES.map(a=>{const path='/knowledge/'+a.slug,full=getArticle(path,lang);let title=full.title,description=full.description;if(!ARTICLE_LANGUAGES.includes(lang)){const i=['es','fr','de','it','pt'].indexOf(lang);if(i>=0)[title,description]=translatedSummaries[a.slug][i];}return {path,slug:a.slug,category:a.category,feature:a.feature,title,description,language:full.language,minutes:articleMinutes(full)};});}
export function getKnowledgeMeta(path,lang){if(path==='/knowledge'){const c=getKnowledgeCopy(lang);return {title:c.title+' | Mindful Path',description:c.lead};}const a=getArticle(path,lang);return a?{title:a.title,description:a.description}:null;}
