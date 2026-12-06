// Public FAQ and account bridge copy. Commercial and provider policy answers are composed from approved source modules.
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
const rows=[
  [
    "nav",
    "FAQ",
    "שאלות נפוצות",
    "Preguntas",
    "FAQ",
    "FAQ",
    "FAQ",
    "Perguntas"
  ],
  [
    "start",
    "Get started",
    "איך מתחילים",
    "Cómo empezar",
    "Commencer",
    "Erste Schritte",
    "Come iniziare",
    "Como começar"
  ],
  [
    "title",
    "Your questions, answered",
    "תשובות לשאלות שלכם",
    "Resolvemos tus dudas",
    "Vos questions, nos réponses",
    "Antworten auf Ihre Fragen",
    "Risposte alle tue domande",
    "Respostas às suas perguntas"
  ],
  [
    "lead",
    "Understand what Mindful Path offers, how to get started, how AI is used and what to know about privacy, pricing and support. Explore at your own pace before deciding whether to join.",
    "הכירו מה Mindful Path מציעה, כיצד מתחילים, מה תפקיד ה־AI ומה חשוב לדעת על פרטיות, מחירים ותמיכה. קבלו מידע בקצב שלכם לפני ההחלטה אם להצטרף.",
    "Conoce qué ofrece Mindful Path, cómo empezar, cómo se utiliza la IA y qué debes saber sobre privacidad, precios y asistencia. Infórmate a tu ritmo antes de decidir si quieres unirte.",
    "Découvrez ce que propose Mindful Path, comment commencer, le rôle de l’IA et les informations importantes sur la confidentialité, les tarifs et l’assistance. Prenez le temps de vous informer avant de décider de nous rejoindre.",
    "Erfahren Sie, was Mindful Path bietet, wie Sie beginnen, welche Rolle KI spielt und was Sie zu Datenschutz, Preisen und Support wissen sollten. Informieren Sie sich in Ihrem Tempo, bevor Sie sich entscheiden.",
    "Scopri cosa offre Mindful Path, come iniziare, quale ruolo ha l’IA e cosa sapere su privacy, prezzi e assistenza. Informati al tuo ritmo prima di decidere se unirti.",
    "Conheça o que o Mindful Path oferece, como começar, o papel da IA e o que importa saber sobre privacidade, preços e apoio. Informe-se ao seu ritmo antes de decidir aderir."
  ],
  [
    "kicker",
    "Clarity before you begin",
    "שקיפות לפני שמתחילים",
    "Claridad antes de empezar",
    "La clarté avant de commencer",
    "Klarheit vor dem Einstieg",
    "Chiarezza prima di iniziare",
    "Clareza antes de começar"
  ],
  [
    "teaserTitle",
    "Good questions deserve clear answers.",
    "לשאלות שלכם מגיעות תשובות ברורות.",
    "Las buenas preguntas merecen respuestas claras.",
    "Les bonnes questions méritent des réponses claires.",
    "Gute Fragen verdienen klare Antworten.",
    "Le buone domande meritano risposte chiare.",
    "Boas perguntas merecem respostas claras."
  ],
  [
    "teaserLead",
    "Learn about the service, your choices and its limits. You do not need an account to read these answers.",
    "הכירו את השירות, את אפשרויות הבחירה שלכם ואת מגבלותיו. אין צורך בחשבון כדי לקרוא את התשובות.",
    "Conoce el servicio, tus opciones y sus límites. No necesitas una cuenta para leer las respuestas.",
    "Découvrez le service, vos choix et ses limites. Aucun compte n’est nécessaire pour lire les réponses.",
    "Lernen Sie den Dienst, Ihre Möglichkeiten und seine Grenzen kennen. Zum Lesen ist kein Konto erforderlich.",
    "Conosci il servizio, le tue possibilità e i suoi limiti. Non serve un account per leggere le risposte.",
    "Conheça o serviço, as suas opções e os seus limites. Não precisa de conta para ler as respostas."
  ],
  [
    "all",
    "View all 15 questions",
    "לכל 15 השאלות והתשובות",
    "Ver las 15 preguntas",
    "Voir les 15 questions",
    "Alle 15 Fragen ansehen",
    "Vedi tutte le 15 domande",
    "Ver as 15 perguntas"
  ],
  [
    "topics",
    "Browse by topic",
    "עיון לפי נושא",
    "Explorar por tema",
    "Parcourir par thème",
    "Nach Themen",
    "Esplora per tema",
    "Explorar por tema"
  ],
  [
    "purpose",
    "About Mindful Path",
    "על Mindful Path",
    "Sobre Mindful Path",
    "À propos de Mindful Path",
    "Über Mindful Path",
    "Informazioni su Mindful Path",
    "Sobre o Mindful Path"
  ],
  [
    "getting",
    "Getting started",
    "תחילת השימוש",
    "Primeros pasos",
    "Premiers pas",
    "Erste Schritte",
    "Primi passi",
    "Primeiros passos"
  ],
  [
    "safety",
    "AI, privacy & your data",
    "AI, פרטיות והמידע שלכם",
    "IA, privacidad y datos",
    "IA, confidentialité et données",
    "KI, Datenschutz und Ihre Daten",
    "IA, privacy e dati",
    "IA, privacidade e dados"
  ],
  [
    "billing",
    "Plans & support",
    "מסלולים ותמיכה",
    "Planes y asistencia",
    "Tarifs et assistance",
    "Tarife und Support",
    "Piani e assistenza",
    "Planos e apoio"
  ],
  [
    "startTitle",
    "Your first step, on your terms.",
    "הצעד הראשון, בדרך שמתאימה לכם.",
    "Tu primer paso, a tu manera.",
    "Votre premier pas, à votre façon.",
    "Ihr erster Schritt, auf Ihre Weise.",
    "Il tuo primo passo, a modo tuo.",
    "O seu primeiro passo, à sua maneira."
  ],
  [
    "startLead",
    "You can explore the public website without an account. When you feel ready, continue to the existing Mindful Path account screen to sign in or create an account. Read what the service offers and its limits before sharing personal information.",
    "אפשר להכיר את האתר הציבורי ללא חשבון. כשתרצו, עברו למסך החשבון הקיים של Mindful Path כדי להתחבר או לפתוח חשבון. הכירו את השירות ואת מגבלותיו לפני שתמסרו מידע אישי.",
    "Puedes explorar el sitio público sin cuenta. Cuando estés listo, continúa a la pantalla de cuenta de Mindful Path para iniciar sesión o crear una cuenta. Infórmate sobre el servicio y sus límites antes de compartir datos personales.",
    "Vous pouvez explorer le site public sans compte. Lorsque vous le souhaitez, accédez à l’écran de compte de Mindful Path pour vous connecter ou créer un compte. Informez-vous sur le service et ses limites avant de partager des informations personnelles.",
    "Sie können die öffentliche Website ohne Konto erkunden. Wenn Sie bereit sind, öffnen Sie den bestehenden Kontobildschirm von Mindful Path, um sich anzumelden oder ein Konto zu erstellen. Informieren Sie sich vor persönlichen Angaben über den Dienst und seine Grenzen.",
    "Puoi esplorare il sito pubblico senza account. Quando vuoi, passa alla schermata account di Mindful Path per accedere o creare un account. Informati sul servizio e sui suoi limiti prima di condividere dati personali.",
    "Pode explorar o sítio público sem conta. Quando estiver preparado, prossiga para o ecrã de conta do Mindful Path para iniciar sessão ou criar conta. Informe-se sobre o serviço e os seus limites antes de partilhar informação pessoal."
  ],
  [
    "startKicker",
    "Choose how to continue",
    "בחרו כיצד להמשיך",
    "Elige cómo continuar",
    "Choisissez comment poursuivre",
    "Wählen Sie Ihren nächsten Schritt",
    "Scegli come continuare",
    "Escolha como continuar"
  ],
  [
    "exploreTitle",
    "I want to explore first",
    "אני רוצה להכיר תחילה",
    "Quiero explorar primero",
    "Je souhaite d’abord découvrir",
    "Ich möchte mich erst informieren",
    "Voglio prima esplorare",
    "Quero conhecer primeiro"
  ],
  [
    "exploreText",
    "See the app screens, try fictional examples and read the knowledge center. No account or personal answers are required.",
    "צפו במסכי האפליקציה, התנסו בדוגמאות בדיוניות וקראו במרכז הידע. אין צורך בחשבון או בתשובות אישיות.",
    "Mira las pantallas, explora ejemplos ficticios y lee el centro de conocimiento. No necesitas cuenta ni respuestas personales.",
    "Découvrez les écrans, explorez des exemples fictifs et lisez les articles. Aucun compte ni réponse personnelle n’est nécessaire.",
    "Sehen Sie App-Ansichten, erkunden Sie fiktive Beispiele und lesen Sie die Artikel. Kein Konto und keine persönlichen Antworten nötig.",
    "Guarda le schermate, esplora esempi fittizi e leggi gli articoli. Non servono account o risposte personali.",
    "Veja os ecrãs, explore exemplos fictícios e leia os artigos. Não são necessárias conta nem respostas pessoais."
  ],
  [
    "newTitle",
    "I'm new to Mindful Path",
    "אני חדש/ה ב־Mindful Path",
    "Soy nuevo en Mindful Path",
    "Je découvre Mindful Path",
    "Ich bin neu bei Mindful Path",
    "Sono nuovo su Mindful Path",
    "Sou novo no Mindful Path"
  ],
  [
    "newText",
    "Open the account screen and choose the create-account option. Follow the existing sign-up and verification steps and the service's adult eligibility and consent requirements.",
    "פתחו את מסך החשבון ובחרו באפשרות יצירת חשבון. המשיכו בהתאם לשלבי ההרשמה והאימות הקיימים, ולדרישות הגיל וההסכמה של השירות.",
    "Abre la pantalla de cuenta y elige crear una cuenta. Sigue los pasos existentes de registro y verificación y los requisitos de edad y consentimiento.",
    "Ouvrez l’écran de compte et choisissez l’option de création de compte. Suivez les étapes existantes d’inscription, de vérification, d’âge et de consentement.",
    "Öffnen Sie den Kontobildschirm und wählen Sie die Kontoerstellung. Folgen Sie den bestehenden Registrierungs-, Prüfungs-, Alters- und Einwilligungsschritten.",
    "Apri la schermata account e scegli di creare un account. Segui i passaggi esistenti di registrazione e verifica e i requisiti di età e consenso.",
    "Abra o ecrã de conta e escolha criar conta. Siga os passos existentes de registo e verificação e os requisitos de idade e consentimento."
  ],
  [
    "existingTitle",
    "I already have an account",
    "כבר יש לי חשבון",
    "Ya tengo una cuenta",
    "J’ai déjà un compte",
    "Ich habe bereits ein Konto",
    "Ho già un account",
    "Já tenho uma conta"
  ],
  [
    "existingText",
    "Sign in using the same account you used previously to return to your saved records. If you need to change the language, use the language selector on the app's account screen.",
    "התחברו באמצעות אותו חשבון שבו השתמשתם קודם כדי לחזור לרשומות שלכם. אם תרצו לשנות שפה, השתמשו בבורר השפות במסך החשבון של האפליקציה.",
    "Accede con la misma cuenta que utilizaste antes para volver a tus registros. Si necesitas cambiar el idioma, utiliza el selector de la pantalla de cuenta.",
    "Connectez-vous avec le même compte pour retrouver vos entrées. Si nécessaire, utilisez le sélecteur de langue de l’écran de compte.",
    "Melden Sie sich mit demselben Konto an, um Ihre Einträge wieder aufzurufen. Bei Bedarf wählen Sie die Sprache am Kontobildschirm.",
    "Accedi con lo stesso account per ritrovare i tuoi dati. Se necessario, usa il selettore della lingua nella schermata account.",
    "Inicie sessão com a mesma conta para consultar os registos guardados. Se necessário, utilize o seletor de idioma no ecrã de conta."
  ],
  [
    "continueAccount",
    "Continue to account access",
    "מעבר למסך החשבון",
    "Continuar al acceso de cuenta",
    "Accéder à l’écran de compte",
    "Zum Kontobildschirm",
    "Vai alla schermata account",
    "Ir para o ecrã de conta"
  ],
  [
    "signin",
    "Sign in",
    "התחברות",
    "Iniciar sesión",
    "Se connecter",
    "Anmelden",
    "Accedi",
    "Iniciar sessão"
  ],
  [
    "beforeTitle",
    "Before you begin",
    "לפני שמתחילים",
    "Antes de empezar",
    "Avant de commencer",
    "Vor dem Start",
    "Prima di iniziare",
    "Antes de começar"
  ],
  [
    "beforeText",
    "The account screen is part of the app on app.mindful-path.me. It may use a different language setting from this public website. No account is created by visiting this page. No payment is requested here.",
    "מסך החשבון הוא חלק מהאפליקציה בדומיין app.mindful-path.me. הגדרת השפה בו עשויה להיות שונה מהאתר הציבורי. ביקור בעמוד זה אינו יוצר חשבון, ואין בו בקשת תשלום.",
    "La pantalla de cuenta pertenece a la app en app.mindful-path.me. Puede tener un idioma distinto al de este sitio público. Visitar esta página no crea una cuenta ni solicita pagos.",
    "L’écran de compte fait partie de l’application sur app.mindful-path.me. Sa langue peut différer de celle du site public. Cette page ne crée pas de compte et ne demande aucun paiement.",
    "Der Kontobildschirm gehört zur App unter app.mindful-path.me. Seine Spracheinstellung kann von der Website abweichen. Der Besuch dieser Seite erstellt kein Konto und fordert keine Zahlung.",
    "La schermata account appartiene all’app su app.mindful-path.me. La lingua può essere diversa da quella del sito pubblico. Visitare questa pagina non crea un account né richiede pagamenti.",
    "O ecrã de conta pertence à aplicação em app.mindful-path.me. O idioma pode ser diferente do sítio público. Visitar esta página não cria conta nem pede pagamento."
  ],
  [
    "helpTitle",
    "Still have a question?",
    "עדיין יש לכם שאלה?",
    "¿Tienes otra pregunta?",
    "Une autre question ?",
    "Noch eine Frage?",
    "Hai altre domande?",
    "Tem outra questão?"
  ],
  [
    "helpText",
    "Read the relevant policies or contact support. Do not include passwords, payment-card details, private journal entries or sensitive conversation content in a support message.",
    "קראו את המדיניות הרלוונטית או פנו לתמיכה. אל תכללו בהודעת תמיכה סיסמאות, פרטי כרטיסי תשלום, רשומות יומן פרטיות או תוכן רגיש משיחות.",
    "Consulta las políticas pertinentes o contacta con asistencia. No incluyas contraseñas, datos de tarjetas, entradas privadas del diario ni conversaciones sensibles.",
    "Consultez les politiques concernées ou contactez l’assistance. N’envoyez ni mots de passe, ni données de carte, ni entrées privées du journal, ni conversations sensibles.",
    "Lesen Sie die entsprechenden Richtlinien oder wenden Sie sich an den Support. Senden Sie keine Passwörter, Kartendaten, privaten Tagebucheinträge oder sensiblen Gesprächsinhalte.",
    "Leggi le politiche pertinenti o contatta l’assistenza. Non inviare password, dati di carte, voci private del diario o conversazioni sensibili.",
    "Consulte as políticas relevantes ou contacte o apoio. Não envie palavras-passe, dados de cartões, registos privados do diário ou conversas sensíveis."
  ],
  [
    "emergency",
    "If you are in immediate danger or need urgent help, contact local emergency services or an appropriate crisis service. Do not wait for an app or support-email response.",
    "אם אתם בסכנה מיידית או זקוקים לעזרה דחופה, פנו לשירותי החירום המקומיים או לשירות סיוע מתאים במצבי משבר. אל תמתינו לתשובת האפליקציה או לדוא״ל התמיכה.",
    "Si estás en peligro inmediato o necesitas ayuda urgente, contacta con los servicios de emergencia locales o un servicio de crisis adecuado. No esperes una respuesta de la app o del correo de asistencia.",
    "En cas de danger immédiat ou de besoin urgent, contactez les services d’urgence locaux ou un service de crise adapté. N’attendez pas une réponse de l’application ou de l’assistance par e-mail.",
    "Bei unmittelbarer Gefahr oder dringendem Hilfebedarf wenden Sie sich an örtliche Notdienste oder einen geeigneten Krisendienst. Warten Sie nicht auf die App oder eine Support-E-Mail.",
    "Se sei in pericolo immediato o hai bisogno di aiuto urgente, contatta i servizi di emergenza locali o un servizio di crisi adeguato. Non attendere una risposta dall’app o dall’assistenza via e-mail.",
    "Se estiver em perigo imediato ou precisar de ajuda urgente, contacte os serviços de emergência locais ou um serviço de crise adequado. Não espere por uma resposta da aplicação ou do apoio por e-mail."
  ],
  [
    "privacyTitle",
    "Know your privacy choices",
    "הכירו את אפשרויות הפרטיות שלכם",
    "Conoce tus opciones de privacidad",
    "Connaissez vos choix de confidentialité",
    "Kennen Sie Ihre Datenschutzmöglichkeiten",
    "Conosci le opzioni di privacy",
    "Conheça as suas opções de privacidade"
  ]
];
const questions=[
  {
    "id": "what",
    "category": "purpose",
    "question": [
      "What is Mindful Path?",
      "מהי Mindful Path?",
      "¿Qué es Mindful Path?",
      "Qu’est-ce que Mindful Path ?",
      "Was ist Mindful Path?",
      "Che cos’è Mindful Path?",
      "O que é o Mindful Path?"
    ],
    "answer": null,
    "links": [
      [
        "/features",
        "tools"
      ]
    ]
  },
  {
    "id": "age",
    "category": "purpose",
    "question": [
      "Who is the app for?",
      "למי מיועדת האפליקציה?",
      "¿A quién se dirige la aplicación?",
      "À qui s’adresse l’application ?",
      "Für wen ist die App gedacht?",
      "A chi è rivolta l’app?",
      "A quem se destina a aplicação?"
    ],
    "answer": [
      "The service is for adults aged 18 and over who want to explore self-help and everyday reflection. It is not a diagnostic test, and you do not need to identify a health condition to explore the public information.",
      "השירות מיועד למבוגרים בני 18 ומעלה המעוניינים להכיר כלי עזרה עצמית והתבוננות יומיומית. אין מדובר במבחן אבחוני, ואין צורך לזהות בעיה רפואית כדי לעיין במידע הציבורי.",
      "El servicio está dirigido a mayores de 18 años que desean explorar la autoayuda y la reflexión cotidiana. No es una prueba diagnóstica ni necesitas identificar una condición de salud para consultar la información pública.",
      "Le service s’adresse aux adultes de 18 ans et plus souhaitant découvrir l’auto-assistance et la réflexion quotidienne. Ce n’est pas un test diagnostique ; il n’est pas nécessaire d’identifier un problème de santé pour consulter les informations publiques.",
      "Der Dienst richtet sich an Erwachsene ab 18 Jahren, die Selbsthilfe und Alltagsreflexion erkunden möchten. Er ist kein diagnostischer Test. Für die öffentlichen Informationen müssen Sie keine Erkrankung benennen.",
      "Il servizio è rivolto agli adulti dai 18 anni che desiderano esplorare auto-aiuto e riflessione quotidiana. Non è un test diagnostico e non occorre identificare una condizione di salute per consultare le informazioni pubbliche.",
      "O serviço destina-se a adultos a partir dos 18 anos que pretendem explorar autoajuda e reflexão quotidiana. Não é um teste de diagnóstico e não precisa de identificar um problema de saúde para consultar as informações públicas."
    ],
    "links": [
      [
        "/terms",
        "terms"
      ]
    ]
  },
  {
    "id": "care",
    "category": "purpose",
    "question": [
      "Can the app replace therapy or urgent help?",
      "האם האפליקציה מחליפה טיפול או עזרה דחופה?",
      "¿Puede sustituir la terapia o la ayuda urgente?",
      "L’application remplace-t-elle une thérapie ou une aide urgente ?",
      "Kann die App Therapie oder dringende Hilfe ersetzen?",
      "L’app può sostituire la terapia o l’aiuto urgente?",
      "A aplicação substitui terapia ou ajuda urgente?"
    ],
    "answer": null,
    "links": [
      [
        "/knowledge/cbt-basics",
        "knowledge"
      ]
    ]
  },
  {
    "id": "try",
    "category": "getting",
    "question": [
      "Can I explore before opening an account?",
      "האם אפשר להכיר את האפליקציה לפני פתיחת חשבון?",
      "¿Puedo explorar antes de crear una cuenta?",
      "Puis-je découvrir l’application avant de créer un compte ?",
      "Kann ich die App vor der Kontoerstellung erkunden?",
      "Posso esplorare prima di creare un account?",
      "Posso explorar antes de criar conta?"
    ],
    "answer": [
      "Yes. The public tour includes real app screenshots with fictional records and four interactive examples. All eight educational articles are available in seven languages. No personal answers or AI calls are needed for these public examples. The actual account features require sign-in.",
      "כן. הסיור הציבורי כולל צילומי מסך מהאפליקציה עם רשומות בדיוניות וארבע התנסויות אינטראקטיביות. כל שמונת המאמרים החינוכיים זמינים בשבע שפות. הדוגמאות אינן דורשות תשובות אישיות או קריאות AI. השימוש בכלים האישיים דורש התחברות.",
      "Sí. La visita pública incluye capturas reales con registros ficticios y cuatro ejemplos interactivos. Los ocho artículos están disponibles en siete idiomas. Los ejemplos no requieren respuestas personales ni llamadas a IA. Las funciones de cuenta requieren iniciar sesión.",
      "Oui. La visite publique comprend des captures réelles avec des données fictives et quatre exemples interactifs. Les huit articles sont disponibles en sept langues. Ces exemples ne demandent ni réponses personnelles ni appels à l’IA. Les fonctionnalités personnelles nécessitent une connexion.",
      "Ja. Der öffentliche Rundgang zeigt echte App-Ansichten mit fiktiven Daten und vier interaktive Beispiele. Alle acht Artikel sind in sieben Sprachen verfügbar. Die Beispiele benötigen keine persönlichen Antworten oder KI-Aufrufe. Persönliche Kontofunktionen erfordern eine Anmeldung.",
      "Sì. La visita pubblica include schermate reali con dati fittizi e quattro esempi interattivi. Gli otto articoli sono disponibili in sette lingue. Gli esempi non richiedono risposte personali né chiamate all’IA. Le funzioni personali richiedono l’accesso.",
      "Sim. A visita pública inclui capturas reais com dados fictícios e quatro exemplos interativos. Os oito artigos estão disponíveis em sete idiomas. Os exemplos não exigem respostas pessoais nem chamadas de IA. As funcionalidades da conta exigem início de sessão."
    ],
    "links": [
      [
        "/tour",
        "tour"
      ],
      [
        "/knowledge",
        "knowledge"
      ]
    ]
  },
  {
    "id": "account",
    "category": "getting",
    "question": [
      "How do I create an account or sign in?",
      "כיצד יוצרים חשבון או מתחברים?",
      "¿Cómo creo una cuenta o inicio sesión?",
      "Comment créer un compte ou me connecter ?",
      "Wie erstelle ich ein Konto oder melde mich an?",
      "Come creo un account o accedo?",
      "Como crio conta ou inicio sessão?"
    ],
    "answer": [
      "Continue to the existing app account screen. New users choose the create-account option and follow the verification and eligibility steps. Returning users use their existing sign-in method. You can change the app language on its account screen; an internet connection is required.",
      "עברו למסך החשבון הקיים של האפליקציה. משתמשים חדשים בוחרים ביצירת חשבון וממשיכים בהתאם לשלבי האימות והזכאות. משתמשים חוזרים משתמשים בדרך ההתחברות הקיימת. אפשר לשנות שפה במסך החשבון; נדרש חיבור לאינטרנט.",
      "Continúa a la pantalla de cuenta de la app. Los usuarios nuevos eligen crear cuenta y siguen los pasos de verificación y elegibilidad. Los usuarios existentes utilizan su método de acceso habitual. Puedes cambiar el idioma en esa pantalla; se necesita internet.",
      "Accédez à l’écran de compte existant. Les nouveaux utilisateurs choisissent de créer un compte puis suivent les étapes de vérification et d’éligibilité. Les autres utilisent leur méthode de connexion habituelle. Vous pouvez changer la langue sur cet écran ; une connexion internet est nécessaire.",
      "Öffnen Sie den bestehenden Kontobildschirm. Neue Nutzer wählen die Kontoerstellung und folgen den Prüfungs- und Zugangsvoraussetzungen. Bestehende Nutzer verwenden ihre bisherige Anmeldemethode. Die App-Sprache lässt sich dort ändern; Internet ist erforderlich.",
      "Vai alla schermata account esistente. I nuovi utenti scelgono di creare un account e seguono i passaggi di verifica e idoneità. Gli utenti esistenti usano il proprio metodo di accesso. Puoi cambiare lingua nella schermata account; è necessario internet.",
      "Prossiga para o ecrã de conta existente. Novos utilizadores escolhem criar conta e seguem os passos de verificação e elegibilidade. Os restantes utilizam o método de acesso habitual. Pode alterar o idioma nesse ecrã; é necessária ligação à internet."
    ],
    "links": [
      [
        "/start",
        "start"
      ]
    ]
  },
  {
    "id": "seven-days",
    "category": "getting",
    "question": [
      "What is the seven-day starter path?",
      "מהו מסלול הפתיחה לשבעה ימים?",
      "¿Qué es el recorrido inicial de siete días?",
      "Qu’est-ce que le parcours initial de sept jours ?",
      "Was ist der Sieben-Tage-Einstieg?",
      "Cos’è il percorso iniziale di sette giorni?",
      "O que é o percurso inicial de sete dias?"
    ],
    "answer": [
      "The path introduces seven themes: thoughts and emotions, automatic thoughts, thinking patterns, space before reacting, balanced thoughts, everyday practice, and review. Explore the themes in the public tour, or follow guided activities inside the app. Seven days describe the sequence, not a promise of improvement.",
      "המסלול מציג שבעה נושאים: מחשבות ורגשות, מחשבות אוטומטיות, דפוסי חשיבה, מרווח לפני תגובה, מחשבה מאוזנת, תרגול יומיומי וסיכום. אפשר להכיר את הנושאים בסיור הציבורי או להתקדם בפעילויות המודרכות באפליקציה. שבעה ימים מתארים את הרצף, לא הבטחה לשיפור.",
      "El recorrido presenta siete temas: pensamientos y emociones, pensamientos automáticos, patrones de pensamiento, pausa antes de reaccionar, pensamientos equilibrados, práctica cotidiana y revisión. Explóralos en la visita pública o sigue las actividades guiadas de la app. Siete días describen la secuencia, no una promesa de mejoría.",
      "Le parcours présente sept thèmes : pensées et émotions, pensées automatiques, schémas de pensée, pause avant de réagir, pensées équilibrées, pratique quotidienne et bilan. Découvrez-les dans la visite publique ou suivez les activités guidées dans l’application. Sept jours désignent la séquence, pas une promesse d’amélioration.",
      "Der Pfad umfasst sieben Themen: Gedanken und Gefühle, automatische Gedanken, Denkmuster, Abstand vor einer Reaktion, ausgewogene Gedanken, Alltagspraxis und Rückblick. Erkunden Sie die Themen im Rundgang oder folgen Sie den angeleiteten Aktivitäten in der App. Sieben Tage beschreiben die Abfolge, keine Verbesserungszusage.",
      "Il percorso presenta sette temi: pensieri ed emozioni, pensieri automatici, schemi di pensiero, pausa prima di reagire, pensieri equilibrati, pratica quotidiana e riepilogo. Esplorali nella visita pubblica o segui le attività guidate nell’app. Sette giorni descrivono la sequenza, non una promessa di miglioramento.",
      "O percurso apresenta sete temas: pensamentos e emoções, pensamentos automáticos, padrões de pensamento, pausa antes de reagir, pensamentos equilibrados, prática quotidiana e revisão. Explore-os na visita pública ou siga as atividades guiadas na aplicação. Sete dias descrevem a sequência, não uma promessa de melhoria."
    ],
    "links": [
      [
        "/tour#path-demo",
        "tour"
      ],
      [
        "/knowledge/seven-day-start",
        "knowledge"
      ]
    ]
  },
  {
    "id": "languages",
    "category": "getting",
    "question": [
      "Which languages are supported?",
      "באילו שפות אפשר להשתמש?",
      "¿Qué idiomas están disponibles?",
      "Quelles langues sont disponibles ?",
      "Welche Sprachen werden unterstützt?",
      "Quali lingue sono disponibili?",
      "Que idiomas estão disponíveis?"
    ],
    "answer": null,
    "links": [
      [
        "/knowledge",
        "knowledge"
      ]
    ]
  },
  {
    "id": "ai",
    "category": "safety",
    "question": [
      "What can AI do, and what are its limits?",
      "מה AI יכול לעשות ומהן מגבלותיו?",
      "¿Qué puede hacer la IA y cuáles son sus límites?",
      "Que peut faire l’IA et quelles sont ses limites ?",
      "Was kann KI, und wo liegen ihre Grenzen?",
      "Cosa può fare l’IA e quali sono i suoi limiti?",
      "O que pode a IA fazer e quais são os seus limites?"
    ],
    "answer": [
      "AI-assisted conversations can suggest questions, organize reflection and suggest possible activities. AI can be incorrect, biased or miss important context. It is not a clinician or a crisis service. Check important information independently, avoid relying on it for medical decisions and consult a qualified professional when appropriate.",
      "שיחות בסיוע AI יכולות להציע שאלות מנחות, לסייע בארגון ההתבוננות ולהציע פעילויות. AI עלול לטעות, לשקף הטיות או להחמיץ הקשר חשוב. הוא אינו איש מקצוע או שירות חירום. בדקו מידע חשוב באופן עצמאי, אל תסתמכו עליו להחלטות רפואיות ופנו לאיש מקצוע בעת הצורך.",
      "Las conversaciones con IA pueden sugerir preguntas, organizar la reflexión y proponer actividades. La IA puede equivocarse, reflejar sesgos u omitir contexto importante. No es un profesional ni un servicio de crisis. Verifica la información importante de forma independiente, no dependas de ella para decisiones médicas y consulta a un profesional cuando proceda.",
      "Les conversations assistées par IA peuvent proposer des questions, structurer la réflexion et suggérer des activités. L’IA peut se tromper, refléter des biais ou manquer de contexte. Ce n’est ni un clinicien ni un service d’urgence. Vérifiez les informations importantes de façon indépendante, ne vous y fiez pas pour les décisions médicales et consultez un professionnel si nécessaire.",
      "KI-gestützte Gespräche können Fragen, Struktur und mögliche Aktivitäten anbieten. KI kann sich irren, Verzerrungen wiedergeben oder wichtigen Kontext übersehen. Sie ist keine klinische Fachperson und kein Krisendienst. Prüfen Sie wichtige Informationen unabhängig, verlassen Sie sich bei medizinischen Entscheidungen nicht darauf und konsultieren Sie bei Bedarf Fachpersonal.",
      "Le conversazioni assistite dall’IA possono suggerire domande, strutturare la riflessione e proporre attività. L’IA può sbagliare, riflettere pregiudizi o perdere contesto importante. Non è un professionista clinico né un servizio di crisi. Verifica le informazioni importanti, non affidarti all’IA per decisioni mediche e consulta un professionista quando opportuno.",
      "As conversas com apoio de IA podem sugerir perguntas, organizar a reflexão e propor atividades. A IA pode errar, refletir enviesamentos ou ignorar contexto importante. Não é um profissional clínico nem um serviço de crise. Verifique informações importantes, não dependa dela para decisões médicas e consulte um profissional quando adequado."
    ],
    "links": [
      [
        "/knowledge/ai-reflection",
        "knowledge"
      ]
    ]
  },
  {
    "id": "data",
    "category": "safety",
    "question": [
      "How is my information handled?",
      "כיצד מטופל המידע שלי?",
      "¿Cómo se trata mi información?",
      "Comment mes informations sont-elles traitées ?",
      "Wie werden meine Informationen verarbeitet?",
      "Come vengono trattate le mie informazioni?",
      "Como é tratada a minha informação?"
    ],
    "answer": [
      "The public examples do not ask for personal answers. Inside the app, your account, records and conversations are handled according to the Privacy Notice; service providers may process information. Do not assume that information is inaccessible to providers or excluded from every use. Read the current provider limitations before entering sensitive details.",
      "הדוגמאות הציבוריות אינן מבקשות תשובות אישיות. בתוך האפליקציה החשבון, הרשומות והשיחות מטופלים לפי הודעת הפרטיות, וספקי שירות עשויים לעבד מידע. אין להניח שהמידע אינו נגיש לספקים או מוחרג מכל שימוש. קראו את מגבלות הספק העדכניות לפני הזנת פרטים רגישים.",
      "Los ejemplos públicos no piden respuestas personales. Dentro de la app, tu cuenta, registros y conversaciones se tratan según el aviso de privacidad; los proveedores pueden procesar información. No presupongas que los datos son inaccesibles para los proveedores o están excluidos de todo uso. Lee las limitaciones antes de introducir datos sensibles.",
      "Les exemples publics ne demandent aucune réponse personnelle. Dans l’application, votre compte, vos entrées et conversations sont traités selon la notice de confidentialité ; des prestataires peuvent traiter des informations. Ne présumez pas que celles-ci leur sont inaccessibles ou exclues de tout usage. Lisez les limites actuelles avant de saisir des données sensibles.",
      "Die öffentlichen Beispiele verlangen keine persönlichen Antworten. In der App werden Konto, Einträge und Gespräche gemäß den Datenschutzhinweisen verarbeitet; Dienstleister können Informationen verarbeiten. Gehen Sie nicht davon aus, dass diese für Anbieter unzugänglich oder von jeder Nutzung ausgeschlossen sind. Lesen Sie vor sensiblen Angaben die aktuellen Anbietergrenzen.",
      "Gli esempi pubblici non chiedono risposte personali. Nell’app account, registrazioni e conversazioni sono trattati secondo l’informativa sulla privacy; i fornitori possono elaborare informazioni. Non presumere che i dati siano loro inaccessibili o esclusi da ogni uso. Leggi le limitazioni attuali prima di inserire dati sensibili.",
      "Os exemplos públicos não pedem respostas pessoais. Na aplicação, a conta, os registos e as conversas são tratados segundo o aviso de privacidade; prestadores podem processar informação. Não presuma que a informação lhes é inacessível ou excluída de todas as utilizações. Leia as limitações atuais antes de introduzir dados sensíveis."
    ],
    "links": [
      [
        "/privacy",
        "privacy"
      ]
    ]
  },
  {
    "id": "export",
    "category": "safety",
    "question": [
      "Can I export or remove individual records?",
      "האם אפשר לייצא מידע או למחוק רשומות בודדות?",
      "¿Puedo exportar o eliminar registros individuales?",
      "Puis-je exporter ou supprimer des entrées individuelles ?",
      "Kann ich Daten exportieren oder einzelne Einträge löschen?",
      "Posso esportare o eliminare singole registrazioni?",
      "Posso exportar ou eliminar registos individuais?"
    ],
    "answer": [
      "The app offers a data export in Settings and controls to delete supported individual records. Export coverage may be incomplete; the app distinguishes partial results from a complete export. Provider-managed conversations, attached files and other copies may require separate deletion assistance. Removing selected records does not close your account.",
      "באפליקציה קיימת אפשרות לייצוא מידע בהגדרות וכן פעולות למחיקת רשומות בודדות נתמכות. ייתכן שהייצוא יהיה חלקי; האפליקציה מבדילה בין תוצאה חלקית לייצוא מלא. שיחות, קבצים ועותקים אצל הספק עשויים לדרוש טיפול מחיקה נפרד. מחיקת רשומות נבחרות אינה סוגרת את החשבון.",
      "La app ofrece exportación de datos en Ajustes y eliminación de registros individuales compatibles. La exportación puede ser parcial; la app distingue resultados parciales de una exportación completa. Las conversaciones, archivos y otras copias del proveedor pueden requerir asistencia separada. Eliminar registros no cierra la cuenta.",
      "L’application propose un export dans les paramètres et la suppression d’entrées individuelles prises en charge. L’export peut être partiel ; l’application distingue un résultat partiel d’un export complet. Les conversations, fichiers et autres copies chez les prestataires peuvent nécessiter une démarche séparée. Supprimer des entrées ne ferme pas le compte.",
      "Die App bietet einen Datenexport in den Einstellungen und Löschfunktionen für unterstützte Einträge. Ein Export kann unvollständig sein; die App unterscheidet Teilergebnisse von einem vollständigen Export. Gespräche, Dateien und andere Anbieterkopien können gesonderte Löschhilfe erfordern. Einzelne Einträge zu löschen schließt das Konto nicht.",
      "L’app offre l’esportazione dati nelle impostazioni e la cancellazione di singole registrazioni supportate. L’esportazione può essere parziale; l’app distingue i risultati parziali da quelli completi. Conversazioni, file e altre copie del fornitore possono richiedere assistenza separata. Eliminare registrazioni non chiude l’account.",
      "A aplicação permite exportar dados nas definições e eliminar registos individuais suportados. A exportação pode ser parcial; a aplicação distingue resultados parciais de exportações completas. Conversas, ficheiros e outras cópias do prestador podem exigir apoio separado. Eliminar registos não encerra a conta."
    ],
    "links": [
      [
        "/data-deletion",
        "dataDeletion"
      ],
      [
        "/privacy",
        "privacy"
      ]
    ]
  },
  {
    "id": "delete",
    "category": "safety",
    "question": [
      "How do I delete my account and provider-managed data?",
      "כיצד מוחקים חשבון ומידע המנוהל אצל הספק?",
      "¿Cómo elimino mi cuenta y los datos gestionados por proveedores?",
      "Comment supprimer mon compte et les données gérées par les prestataires ?",
      "Wie lösche ich mein Konto und anbieterverwaltete Daten?",
      "Come elimino il mio account e i dati gestiti dai fornitori?",
      "Como elimino a conta e os dados geridos pelos prestadores?"
    ],
    "answer": null,
    "links": [
      [
        "/account-deletion",
        "accountDeletion"
      ],
      [
        "/privacy",
        "privacy"
      ]
    ]
  },
  {
    "id": "premium",
    "category": "billing",
    "question": [
      "What is included in Premium?",
      "מה כלול ב־Premium?",
      "¿Qué incluye Premium?",
      "Que comprend Premium ?",
      "Was umfasst Premium?",
      "Cosa include Premium?",
      "O que inclui Premium?"
    ],
    "answer": null,
    "links": [
      [
        "/pricing",
        "pricing"
      ],
      [
        "/features#analytics",
        "tools"
      ]
    ]
  },
  {
    "id": "price",
    "category": "billing",
    "question": [
      "How much does the subscription cost, and can I buy it now?",
      "מה מחיר המנוי והאם ניתן לרכוש אותו כעת?",
      "¿Cuánto cuesta la suscripción y puedo comprarla ahora?",
      "Quel est le prix de l’abonnement et puis-je l’acheter maintenant ?",
      "Was kostet das Abonnement und kann ich es schon kaufen?",
      "Quanto costa l’abbonamento e posso acquistarlo ora?",
      "Quanto custa a subscrição e posso comprá-la agora?"
    ],
    "answer": null,
    "links": [
      [
        "/pricing",
        "pricing"
      ]
    ]
  },
  {
    "id": "refund",
    "category": "billing",
    "question": [
      "How do cancellation and refunds work?",
      "כיצד פועלים ביטול מנוי והחזרים?",
      "¿Cómo funcionan la cancelación y los reembolsos?",
      "Comment fonctionnent la résiliation et les remboursements ?",
      "Wie funktionieren Kündigung und Erstattungen?",
      "Come funzionano disdetta e rimborsi?",
      "Como funcionam o cancelamento e os reembolsos?"
    ],
    "answer": null,
    "links": [
      [
        "/refunds",
        "refunds"
      ]
    ]
  },
  {
    "id": "support",
    "category": "billing",
    "question": [
      "How can I contact support?",
      "כיצד ניתן לפנות לתמיכה?",
      "¿Cómo contacto con asistencia?",
      "Comment contacter l’assistance ?",
      "Wie erreiche ich den Support?",
      "Come contatto l’assistenza?",
      "Como contacto o apoio?"
    ],
    "answer": null,
    "links": [
      [
        "/contact",
        "contact"
      ]
    ]
  }
];
export const TRUST_PATHS=Object.freeze(['/faq','/start']);
export const isTrustPath=path=>TRUST_PATHS.includes(path);
export function getTrustCopy(lang){
 const i=Math.max(0,INFORMATION_LANGUAGES.indexOf(lang));
 return {...Object.fromEntries(rows.map(row=>[row[0],row[i+1]])),questions:questions.map(q=>({...q,question:q.question[i],answer:q.answer?.[i]??null}))};
}
export const getTrustMeta=(path,lang)=>{const t=getTrustCopy(lang);return path==='/faq'?{title:t.title,description:t.lead}:{title:t.startTitle,description:t.startLead};};
