// Public fictional cases. The UI and the function use this same dependency-free catalog.
// Keep the original English text intact for existing Android clients.
const SCENARIOS = [
  {
    id: 'panic_attack',
    title: 'Acute Panic Attack',
    difficulty: 'Medium',
    tags: ['panic', 'grounding', 'psychoeducation'],
    description: 'A patient is in the middle of an acute panic attack, convinced they are dying. They are hyperventilating and catastrophizing.',
    patientProfile: `Name: Alex, 28 years old. First panic attack 3 months ago. Has since developed health anxiety and avoids exercise, caffeine, and crowded places for fear of triggering another attack. Currently in acute distress — heart racing, dizzy, convinced something is medically wrong. Has been to the ER twice; all clear. Knows intellectually it's "just anxiety" but cannot shake the terror.`,
    openingMessage: "I can't breathe properly. My heart is pounding. I think I'm having a heart attack again. I know you're going to say it's just anxiety but it doesn't FEEL like just anxiety, I'm genuinely scared right now.",
    category: 'panic'
  },
  {
    id: 'social_anxiety_avoidance',
    title: 'Social Anxiety & Avoidance',
    difficulty: 'Medium',
    tags: ['social anxiety', 'avoidance', 'exposure'],
    description: 'A patient with severe social anxiety is justifying why they cancelled yet another social engagement.',
    patientProfile: `Name: Maya, 34 years old. Severe social anxiety for 10 years. Has been declining invitations, eating lunch alone, and recently turned down a promotion that would require team presentations. Core fear: being judged as stupid or incompetent. Engages in heavy pre- and post-event processing. Uses alcohol to cope at unavoidable social events. Insight is good but motivation to change is low — avoidance works in the short term.`,
    openingMessage: "I cancelled the dinner again. I know what you're going to say. But honestly the anxiety of going was worse than the anxiety of staying home. I texted them I was sick. I feel terrible about lying but also… relieved? Is that bad?",
    category: 'social_anxiety'
  },
  {
    id: 'depression_behavioral_activation',
    title: 'Depression & Withdrawal',
    difficulty: 'Hard',
    tags: ['depression', 'behavioral activation', 'hopelessness'],
    description: 'A patient with moderate depression who is stuck in a withdrawal loop, convinced nothing will help.',
    patientProfile: `Name: Sam, 41 years old. Moderate depression for 2 years following a divorce. Has stopped exercising, cooking, seeing friends, and pursuing hobbies. Sleep is disrupted. Work performance declining. Core belief: "Nothing I do matters, I'm just going through the motions." Has tried antidepressants (partial response). Skeptical of CBT — has been to therapy twice before and says it "didn't work." Comes to sessions but is passive and gives minimal responses.`,
    openingMessage: "Another week, nothing changed. I know you want me to do the activity scheduling thing but I just… didn't. What's the point? I'll probably just feel terrible while doing whatever it is and then feel terrible afterward too.",
    category: 'depression'
  },
  {
    id: 'ocd_reassurance',
    title: 'OCD & Reassurance Seeking',
    difficulty: 'Hard',
    tags: ['OCD', 'ERP', 'reassurance', 'exposure'],
    description: 'A patient with contamination OCD seeking reassurance the therapist must not provide.',
    patientProfile: `Name: Jordan, 22 years old. Contamination OCD. Washes hands 30-50 times per day, avoids public restrooms, cannot touch door handles. Spends 3-4 hours daily in cleaning rituals. Academic performance severely impacted. Has googled "can you get sick from touching X" hundreds of times. Core fear: being responsible for getting someone they love sick. Is seeking reassurance in session — wants therapist to confirm the feared item was "probably clean."`,
    openingMessage: "Okay so I touched the handrail on the way in and I've been spiraling since. I washed my hands three times in your bathroom already. I just need to know — if the handrail had some kind of pathogen on it, would I definitely have already washed it off? Like, can you just reassure me that it's fine?",
    category: 'ocd'
  },
  {
    id: 'trauma_avoidance',
    title: 'Trauma Processing Resistance',
    difficulty: 'Hard',
    tags: ['trauma', 'avoidance', 'psychoeducation', 'pacing'],
    description: 'A trauma survivor who is intellectually aware but resistant to engaging with trauma memories.',
    patientProfile: `Name: Riley, 38 years old. Single-incident trauma (car accident 2 years ago). Avoids driving, highways, news about accidents. Has nightmares 3x/week. Hypervigilant in cars. Has built elaborate life around avoidance — moved closer to work, partners do all the driving. Knows avoidance maintains PTSD but finds the prospect of processing "the event" terrifying. Uses intellectualization as a defense — talks about trauma in third-person clinical terms to avoid emotional engagement.`,
    openingMessage: "I've been reading about EMDR and trauma-focused CBT. Intellectually I understand the avoidance is the problem. I can explain the neuroscience of it. But every time we get close to actually talking about that day, I just… shut down. My mind goes blank. Can we just do more psychoeducation today instead?",
    category: 'trauma'
  },
  {
    id: 'worry_rumination',
    title: 'Chronic Worry & Rumination',
    difficulty: 'Easy',
    tags: ['GAD', 'worry', 'rumination', 'cognitive restructuring'],
    description: 'A patient with generalized anxiety disorder who ruminates excessively and seeks certainty.',
    patientProfile: `Name: Dana, 45 years old. GAD for most of adult life. Worries about health, finances, children's safety, job security — everything. Lies awake at night running through catastrophic scenarios. Insight: "I know I'm a worrier." Core belief: "Worrying keeps me prepared." Has tried meditation (didn't stick). Responds well to CBT but keeps finding new worries to replace old ones. Currently in a worry spiral about an upcoming medical test result (routine, but Dana has convinced herself it will be bad news).`,
    openingMessage: "I'm still waiting for my test results and I can't stop thinking about it. I know the doctor said it was routine but then why did she order it? What if she saw something? I've been googling my symptoms for days. I know I shouldn't but I can't help it.",
    category: 'worry'
  }
];

const locales = {
  en: {
    languageName: 'English',
    difficulty: {"Easy":"Easy","Medium":"Medium","Hard":"Hard"},
    privacy: "Use only fictional details. Your response and the exercise history go to an AI service. Never include information about real patients or identifying details.",
  },
  he: {
    languageName: 'Hebrew',
    difficulty: {"Easy":"קל","Medium":"בינוני","Hard":"מאתגר"},
    privacy: "יש להשתמש בפרטים בדויים בלבד. התשובה והיסטוריית התרגול יישלחו לשירות בינה מלאכותית. אין להזין מידע על מטופלים אמיתיים או פרטים מזהים.",
    cases: {
      panic_attack: {
        "title": "התקף חרדה חריף",
        "description": "דפיקות לב וקוצר נשימה מעוררים פחד מיידי ממוות.",
        "patientProfile": "אלכס, בן 28, חווה התקף ראשון לפני שלושה חודשים. מאז הוא נמנע מספורט, מקפאין וממקומות צפופים. שתי בדיקות במיון לא הרגיעו אותו לאורך זמן. כעת הוא מסוחרר ומבוהל.",
        "openingMessage": "קשה לי לנשום והלב שלי דופק חזק. אני מפחד שזה התקף לב. גם אם זו חרדה, זה מרגיש אמיתי לגמרי.",
        "tags": [
          "חרדה",
          "קרקוע",
          "הסבר"
        ]
      },
      social_anxiety_avoidance: {
        "title": "חרדה חברתית והימנעות",
        "description": "מאיה ביטלה שוב מפגש חברתי ומרגישה הקלה ואשמה גם יחד.",
        "patientProfile": "מאיה, בת 34, חוששת כבר עשר שנים משיפוט של אחרים. היא אוכלת לבד, נמנעת מהזמנות וויתרה על קידום שכרוך בהצגה מול צוות. ההימנעות מקלה עליה לרגע.",
        "openingMessage": "שוב ביטלתי את ארוחת הערב. כתבתי שאני חולה. אני מרגישה רע ששיקרתי, אבל גם הקלה. זה נורא?",
        "tags": [
          "חרדה חברתית",
          "הימנעות",
          "חשיפה"
        ]
      },
      depression_behavioral_activation: {
        "title": "דיכאון והסתגרות",
        "description": "סם מתרחק מפעילויות ומחברים ומתקשה להאמין שמשהו ישתנה.",
        "patientProfile": "סם, בן 41, התגרש לפני שנתיים. מאז הפסיק לבשל, להתאמן ולפגוש חברים. השינה והעבודה נפגעו. אחרי שני ניסיונות טיפול הוא ספקן וממעט לדבר.",
        "openingMessage": "עבר עוד שבוע ולא השתנה כלום. לא תכננתי שום פעילות. מה הטעם אם ארגיש רע גם בזמן הפעילות וגם אחריה?",
        "tags": [
          "דיכאון",
          "הפעלה התנהגותית",
          "חוסר תקווה"
        ]
      },
      ocd_reassurance: {
        "title": "מחשבות טורדניות וחיפוש אישור",
        "description": "ג׳ורדן חושש מזיהום ומבקש ודאות לאחר שנגע במעקה.",
        "patientProfile": "ג׳ורדן, בן 22, שוטף ידיים עשרות פעמים ביום. טקסי ניקיון גוזלים שעות ופוגעים בלימודיו. הוא חושש להדביק אדם קרוב ומחפש תשובות שוב ושוב.",
        "openingMessage": "נגעתי במעקה בדרך לכאן וכבר שטפתי ידיים שלוש פעמים. אפשר להגיד לי בוודאות שהכול ירד ושאין לי ממה לחשוש?",
        "tags": [
          "מחשבות טורדניות",
          "חיפוש אישור",
          "חשיפה"
        ]
      },
      trauma_avoidance: {
        "title": "קושי לדבר על טראומה",
        "description": "ריילי מבינה את דפוס ההימנעות אך מתקשה להתקרב לזיכרון התאונה.",
        "patientProfile": "ריילי, בת 38, עברה תאונת דרכים לפני שנתיים. היא נמנעת מנהיגה, סובלת מסיוטים ונדרכת במכונית. קל לה לדבר על מחקר וקשה לה לדבר על החוויה עצמה.",
        "openingMessage": "קראתי הרבה על טראומה ואני מבינה את ההסברים. כשמתקרבים לאותו יום הראש שלי מתרוקן. אפשר להישאר היום עם ההסבר הכללי?",
        "tags": [
          "טראומה",
          "הימנעות",
          "קצב אישי"
        ]
      },
      worry_rumination: {
        "title": "דאגה מתמשכת ומחשבות חוזרות",
        "description": "דנה מחכה לתוצאות בדיקה שגרתית ומחפשת ודאות.",
        "patientProfile": "דנה, בת 45, דואגת לבריאות, לכסף, לילדים ולעבודה. היא מאמינה שדאגה מכינה אותה לכל מצב. בלילות היא מדמיינת תרחישים קשים ומתקשה לישון.",
        "openingMessage": "אני עדיין מחכה לתוצאות. אם זו בדיקה שגרתית, למה הרופאה הזמינה אותה? כבר כמה ימים אני מחפשת תסמינים באינטרנט ולא מצליחה להפסיק.",
        "tags": [
          "דאגה",
          "מחשבות חוזרות",
          "בחינת מחשבות"
        ]
      },
    },
  },
  es: {
    languageName: 'Spanish',
    difficulty: {"Easy":"Fácil","Medium":"Intermedio","Hard":"Difícil"},
    privacy: "Usa solo datos ficticios. Tu respuesta y el historial del ejercicio se enviarán a un servicio de IA. No incluyas información sobre pacientes reales ni datos identificativos.",
    cases: {
      panic_attack: {
        "title": "Crisis de pánico",
        "description": "Alex siente palpitaciones y teme morir.",
        "patientProfile": "Alex, de 28 años, tuvo su primera crisis hace tres meses. Evita el ejercicio, la cafeína y las multitudes. Dos visitas a urgencias no han disipado el miedo. Ahora siente mareos.",
        "openingMessage": "Me cuesta respirar y el corazón me va a mil. ¿Y si es un infarto? Aunque sea ansiedad, tengo mucho miedo.",
        "tags": [
          "pánico",
          "anclaje al presente",
          "psicoeducación"
        ]
      },
      social_anxiety_avoidance: {
        "title": "Ansiedad social y evitación",
        "description": "Maya vuelve a cancelar una cena y siente alivio y culpa.",
        "patientProfile": "Maya, de 34 años, lleva diez años temiendo el juicio ajeno. Come sola y rechazó un ascenso que implicaba hablar en público. Evitar reuniones le da alivio momentáneo.",
        "openingMessage": "Volví a cancelar la cena. Dije que estaba enferma. Me siento fatal por mentir, pero también aliviada. ¿Está mal?",
        "tags": [
          "ansiedad social",
          "evitación",
          "exposición"
        ]
      },
      depression_behavioral_activation: {
        "title": "Depresión y aislamiento",
        "description": "Sam ha dejado sus actividades y duda que algo pueda cambiar.",
        "patientProfile": "Sam, de 41 años, se divorció hace dos años. Ya no cocina, hace deporte ni ve a sus amigos. Duerme mal, le cuesta trabajar y desconfía de la terapia tras dos intentos.",
        "openingMessage": "Otra semana igual. No hice el plan de actividades. ¿Para qué, si voy a sentirme mal durante la actividad y después?",
        "tags": [
          "depresión",
          "activación conductual",
          "desesperanza"
        ]
      },
      ocd_reassurance: {
        "title": "TOC y búsqueda de certeza",
        "description": "Jordan teme haberse contaminado al tocar una barandilla.",
        "patientProfile": "Jordan, de 22 años, se lava las manos decenas de veces al día. Los rituales de limpieza interfieren en sus estudios. Le preocupa contagiar a alguien cercano y busca garantías una y otra vez.",
        "openingMessage": "Toqué la barandilla al entrar. Ya me lavé las manos tres veces. ¿Puedes asegurarme que no queda nada y que todo está bien?",
        "tags": [
          "TOC",
          "búsqueda de seguridad",
          "exposición"
        ]
      },
      trauma_avoidance: {
        "title": "Dificultad para hablar del trauma",
        "description": "Riley entiende la evitación, pero le cuesta recordar el accidente.",
        "patientProfile": "Riley, de 38 años, sufrió un accidente de tráfico hace dos años. Evita conducir, tiene pesadillas y está en alerta en el coche. Prefiere hablar de teoría a contar lo vivido.",
        "openingMessage": "He leído mucho sobre el trauma. Cada vez que hablamos de ese día me quedo en blanco. ¿Podemos centrarnos hoy en la teoría?",
        "tags": [
          "trauma",
          "evitación",
          "ritmo personal"
        ]
      },
      worry_rumination: {
        "title": "Preocupación y rumiación",
        "description": "Dana espera el resultado de una prueba rutinaria y busca certeza.",
        "patientProfile": "Dana, de 45 años, se preocupa por la salud, el dinero, sus hijos y el trabajo. Cree que preocuparse le ayuda a prepararse. Por la noche imagina lo peor y apenas duerme.",
        "openingMessage": "Sigo esperando los resultados. Si era algo rutinario, ¿por qué pidió la prueba la médica? Llevo días buscando síntomas en internet y no consigo parar.",
        "tags": [
          "preocupación",
          "rumiación",
          "reestructuración cognitiva"
        ]
      },
    },
  },
  fr: {
    languageName: 'French',
    difficulty: {"Easy":"Facile","Medium":"Intermédiaire","Hard":"Difficile"},
    privacy: "Utilisez uniquement des données fictives. Votre réponse et l’historique de l’exercice seront envoyés à un service d’IA. Ne saisissez aucune information sur des patients réels ni aucune donnée permettant d’identifier une personne.",
    cases: {
      panic_attack: {
        "title": "Crise de panique",
        "description": "Alex ressent des palpitations et craint de mourir.",
        "patientProfile": "Alex, 28 ans, a vécu une première crise il y a trois mois. Depuis, Alex évite le sport, la caféine et la foule. Deux passages aux urgences n’ont pas apaisé cette peur. Des vertiges apparaissent.",
        "openingMessage": "J’ai du mal à respirer, mon cœur bat très fort. Et si c’était une crise cardiaque ? Même si c’est de l’anxiété, j’ai vraiment peur.",
        "tags": [
          "panique",
          "ancrage",
          "psychoéducation"
        ]
      },
      social_anxiety_avoidance: {
        "title": "Anxiété sociale et évitement",
        "description": "Maya a encore annulé un dîner. Elle ressent à la fois du soulagement et de la culpabilité.",
        "patientProfile": "Maya, 34 ans, redoute le jugement des autres depuis dix ans. Elle déjeune seule et a refusé une promotion qui impliquait de parler devant un groupe. Éviter les rencontres la soulage sur le moment.",
        "openingMessage": "J’ai encore annulé le dîner. J’ai dit que j’étais malade. Je m’en veux d’avoir menti, mais je me sens aussi soulagée. C’est mal ?",
        "tags": [
          "anxiété sociale",
          "évitement",
          "exposition"
        ]
      },
      depression_behavioral_activation: {
        "title": "Dépression et repli",
        "description": "Sam délaisse ses activités et doute que les choses puissent changer.",
        "patientProfile": "Sam, 41 ans, a divorcé il y a deux ans. Sam ne cuisine plus, ne fait plus de sport et ne voit plus ses amis. Le sommeil et le travail en pâtissent. Deux expériences de thérapie ont laissé des doutes.",
        "openingMessage": "Encore une semaine sans changement. Je n’ai rien prévu. À quoi bon si je me sens mal pendant l’activité et encore après ?",
        "tags": [
          "dépression",
          "activation comportementale",
          "découragement"
        ]
      },
      ocd_reassurance: {
        "title": "TOC et besoin d’être rassuré",
        "description": "Jordan craint une contamination après avoir touché une rampe.",
        "patientProfile": "Jordan, 22 ans, se lave les mains des dizaines de fois par jour. Les rituels de nettoyage perturbent ses études. La peur de contaminer un proche pousse Jordan à demander sans cesse des garanties.",
        "openingMessage": "J’ai touché la rampe en arrivant et je me suis déjà lavé les mains trois fois. Vous pouvez me garantir que tout est parti et que je ne risque rien ?",
        "tags": [
          "TOC",
          "réassurance",
          "exposition"
        ]
      },
      trauma_avoidance: {
        "title": "Difficulté à évoquer un traumatisme",
        "description": "Riley comprend l’évitement mais peine à évoquer l’accident.",
        "patientProfile": "Riley, 38 ans, a eu un accident de voiture il y a deux ans. Riley évite de conduire, fait des cauchemars et reste sur le qui-vive en voiture. Parler de théorie est plus facile que raconter son vécu.",
        "openingMessage": "J’ai beaucoup lu sur les traumatismes. Dès qu’on aborde cette journée, c’est le vide. Est-ce qu’on peut rester sur la théorie aujourd’hui ?",
        "tags": [
          "traumatisme",
          "évitement",
          "rythme personnel"
        ]
      },
      worry_rumination: {
        "title": "Inquiétude et ruminations",
        "description": "Dana attend les résultats d’un examen de routine et cherche des certitudes.",
        "patientProfile": "Dana, 45 ans, s’inquiète pour sa santé, ses finances, ses enfants et son emploi. Pour elle, s’inquiéter permet de se préparer. La nuit, elle imagine le pire et dort peu.",
        "openingMessage": "J’attends toujours les résultats. Si c’était un simple contrôle, pourquoi la médecin l’a-t-elle demandé ? Je passe mes journées à chercher mes symptômes en ligne et je n’arrive pas à arrêter.",
        "tags": [
          "inquiétude",
          "ruminations",
          "restructuration cognitive"
        ]
      },
    },
  },
  de: {
    languageName: 'German',
    difficulty: {"Easy":"Leicht","Medium":"Mittel","Hard":"Schwer"},
    privacy: "Verwenden Sie nur erfundene Angaben. Ihre Antwort und der Übungsverlauf werden an einen KI-Dienst gesendet. Geben Sie keine Informationen über echte Patienten oder identifizierende Daten ein.",
    cases: {
      panic_attack: {
        "title": "Akute Panikattacke",
        "description": "Alex hat Herzrasen und Todesangst.",
        "patientProfile": "Alex ist 28 und hatte vor drei Monaten die erste Panikattacke. Seitdem meidet Alex Sport, Koffein und Menschenmengen. Auch nach zwei Besuchen in der Notaufnahme bleibt die Angst. Jetzt kommt Schwindel dazu.",
        "openingMessage": "Ich bekomme kaum Luft und mein Herz rast. Was, wenn es ein Herzinfarkt ist? Auch wenn es Angst sein könnte, fühlt es sich furchtbar an.",
        "tags": [
          "Panik",
          "Orientierung im Hier und Jetzt",
          "Psychoedukation"
        ]
      },
      social_anxiety_avoidance: {
        "title": "Soziale Angst und Vermeidung",
        "description": "Maya hat erneut ein Abendessen abgesagt und empfindet Erleichterung und Schuld.",
        "patientProfile": "Maya ist 34 und fürchtet seit zehn Jahren, von anderen beurteilt zu werden. Sie isst allein und lehnte eine Beförderung mit Präsentationspflicht ab. Absagen entlasten sie kurzfristig.",
        "openingMessage": "Ich habe das Essen wieder abgesagt und geschrieben, ich sei krank. Mir tut die Lüge leid, aber ich bin auch erleichtert. Ist das schlimm?",
        "tags": [
          "soziale Angst",
          "Vermeidung",
          "Exposition"
        ]
      },
      depression_behavioral_activation: {
        "title": "Depression und Rückzug",
        "description": "Sam zieht sich zurück und zweifelt daran, dass sich etwas ändern kann.",
        "patientProfile": "Sam ist 41 und seit zwei Jahren geschieden. Kochen, Sport und Treffen mit Freunden fallen weg. Schlaf und Arbeit leiden darunter. Nach zwei Therapieversuchen ist Sam skeptisch.",
        "openingMessage": "Wieder eine Woche ohne Veränderung. Ich habe keine Aktivitäten geplant. Wozu auch, wenn ich mich dabei und danach ohnehin schlecht fühle?",
        "tags": [
          "Depression",
          "Verhaltensaktivierung",
          "Hoffnungslosigkeit"
        ]
      },
      ocd_reassurance: {
        "title": "Zwang und Rückversicherung",
        "description": "Jordan befürchtet nach dem Berühren eines Geländers eine Verunreinigung.",
        "patientProfile": "Jordan ist 22 und wäscht sich täglich Dutzende Male die Hände. Reinigungsrituale beeinträchtigen das Studium. Aus Sorge, Angehörige anzustecken, sucht Jordan immer wieder Bestätigung.",
        "openingMessage": "Ich habe auf dem Weg hierher das Geländer angefasst und mir schon dreimal die Hände gewaschen. Können Sie mir versichern, dass alles weg ist?",
        "tags": [
          "Zwänge",
          "Rückversicherung",
          "Exposition"
        ]
      },
      trauma_avoidance: {
        "title": "Über ein Trauma sprechen",
        "description": "Riley versteht das Vermeidungsmuster, kann aber kaum über den Unfall sprechen.",
        "patientProfile": "Riley ist 38 und hatte vor zwei Jahren einen Autounfall. Seitdem meidet Riley das Autofahren, hat Albträume und ist im Auto ständig wachsam. Über Theorie zu reden fällt leichter als über das Erlebte.",
        "openingMessage": "Ich habe viel über Trauma gelesen. Sobald es um diesen Tag geht, ist mein Kopf leer. Können wir heute bei der Theorie bleiben?",
        "tags": [
          "Trauma",
          "Vermeidung",
          "eigenes Tempo"
        ]
      },
      worry_rumination: {
        "title": "Anhaltende Sorgen und Grübeln",
        "description": "Dana wartet auf ein Routineergebnis und sucht Gewissheit.",
        "patientProfile": "Dana ist 45 und sorgt sich um Gesundheit, Geld, Kinder und Beruf. Sie glaubt, Sorgen würden sie vorbereiten. Nachts stellt sie sich das Schlimmste vor und schläft kaum.",
        "openingMessage": "Ich warte immer noch auf den Befund. Wenn es nur Routine ist, warum hat die Ärztin die Untersuchung angeordnet? Seit Tagen suche ich online nach Symptomen und kann nicht aufhören.",
        "tags": [
          "Sorgen",
          "Grübeln",
          "kognitive Umstrukturierung"
        ]
      },
    },
  },
  it: {
    languageName: 'Italian',
    difficulty: {"Easy":"Facile","Medium":"Intermedio","Hard":"Difficile"},
    privacy: "Usa solo dati inventati. La risposta e la cronologia dell’esercizio vengono inviate a un servizio di IA. Non inserire informazioni su pazienti reali o dati identificativi.",
    cases: {
      panic_attack: {
        "title": "Attacco di panico",
        "description": "Alex avverte palpitazioni e teme di morire.",
        "patientProfile": "Alex ha 28 anni e ha avuto il primo attacco tre mesi fa. Evita sport, caffeina e luoghi affollati. Due visite al pronto soccorso non hanno placato la paura. Ora prova anche vertigini.",
        "openingMessage": "Faccio fatica a respirare e il cuore batte fortissimo. E se fosse un infarto? Anche se fosse ansia, ho davvero paura.",
        "tags": [
          "panico",
          "radicamento",
          "psicoeducazione"
        ]
      },
      social_anxiety_avoidance: {
        "title": "Ansia sociale ed evitamento",
        "description": "Maya ha di nuovo disdetto una cena e prova sollievo e senso di colpa.",
        "patientProfile": "Maya, 34 anni, teme da dieci anni il giudizio altrui. Pranza da sola e ha rifiutato una promozione che richiedeva di parlare in pubblico. Evitare gli incontri le dà un sollievo temporaneo.",
        "openingMessage": "Ho disdetto di nuovo la cena. Ho detto che stavo male. Mi dispiace aver mentito, ma mi sento anche sollevata. È sbagliato?",
        "tags": [
          "ansia sociale",
          "evitamento",
          "esposizione"
        ]
      },
      depression_behavioral_activation: {
        "title": "Depressione e isolamento",
        "description": "Sam si è allontanato dalle attività quotidiane e dubita che qualcosa possa cambiare.",
        "patientProfile": "Sam ha 41 anni e ha divorziato due anni fa. Non cucina più, non fa sport e non vede gli amici. Dorme male e fatica al lavoro. Due esperienze di terapia lo hanno lasciato scettico.",
        "openingMessage": "Un’altra settimana e niente è cambiato. Non ho pianificato attività. A che serve se starò male durante e anche dopo?",
        "tags": [
          "depressione",
          "attivazione comportamentale",
          "sfiducia"
        ]
      },
      ocd_reassurance: {
        "title": "Disturbo ossessivo compulsivo e rassicurazioni",
        "description": "Jordan teme una contaminazione dopo aver toccato il corrimano.",
        "patientProfile": "Jordan ha 22 anni e si lava le mani decine di volte al giorno. I rituali di pulizia interferiscono con lo studio. Teme di contagiare una persona cara e cerca continue rassicurazioni.",
        "openingMessage": "Ho toccato il corrimano entrando e mi sono già lavato le mani tre volte. Mi può garantire che non è rimasto nulla e che va tutto bene?",
        "tags": [
          "DOC",
          "rassicurazione",
          "esposizione"
        ]
      },
      trauma_avoidance: {
        "title": "Difficoltà a parlare del trauma",
        "description": "Riley comprende il meccanismo di evitamento ma fatica a ricordare l’incidente.",
        "patientProfile": "Riley ha 38 anni e ha avuto un incidente stradale due anni fa. Evita di guidare, ha incubi ed è sempre in allerta in auto. Preferisce la teoria al racconto di ciò che ha vissuto.",
        "openingMessage": "Ho letto molto sul trauma. Ogni volta che ci avviciniamo a quel giorno mi si svuota la mente. Oggi possiamo parlare solo della teoria?",
        "tags": [
          "trauma",
          "evitamento",
          "ritmo personale"
        ]
      },
      worry_rumination: {
        "title": "Preoccupazione e rimuginio",
        "description": "Dana attende gli esiti di un esame di routine e cerca certezze.",
        "patientProfile": "Dana ha 45 anni e si preoccupa per la salute, il denaro, i figli e il lavoro. Crede che preoccuparsi la aiuti a prepararsi. Di notte immagina il peggio e dorme poco.",
        "openingMessage": "Aspetto ancora i risultati. Se era un esame di routine, perché la dottoressa l’ha prescritto? Cerco i sintomi online da giorni e non riesco a smettere.",
        "tags": [
          "preoccupazione",
          "rimuginio",
          "ristrutturazione cognitiva"
        ]
      },
    },
  },
  pt: {
    languageName: 'Portuguese',
    difficulty: {"Easy":"Fácil","Medium":"Intermédio","Hard":"Difícil"},
    privacy: "Usa apenas dados fictícios. A tua resposta e o histórico do exercício serão enviados a um serviço de IA. Não incluas informações sobre pacientes reais nem dados identificativos.",
    cases: {
      panic_attack: {
        "title": "Ataque de pânico",
        "description": "Alex sente palpitações e tem medo de morrer.",
        "patientProfile": "Alex tem 28 anos e teve o primeiro ataque há três meses. Evita exercício, cafeína e multidões. Duas idas às urgências não aliviaram o medo. Agora sente tonturas.",
        "openingMessage": "Custa-me respirar e o coração está a bater muito depressa. E se for um enfarte? Mesmo que seja ansiedade, estou com muito medo.",
        "tags": [
          "pânico",
          "atenção ao presente",
          "psicoeducação"
        ]
      },
      social_anxiety_avoidance: {
        "title": "Ansiedade social e evitamento",
        "description": "Maya voltou a cancelar um jantar e sente alívio e culpa.",
        "patientProfile": "Maya tem 34 anos e receia o julgamento dos outros há dez anos. Almoça sozinha e recusou uma promoção que exigia apresentações em público. Evitar encontros dá-lhe alívio imediato.",
        "openingMessage": "Voltei a cancelar o jantar. Disse que estava doente. Sinto-me mal por ter mentido, mas também aliviada. Isso é mau?",
        "tags": [
          "ansiedade social",
          "evitamento",
          "exposição"
        ]
      },
      depression_behavioral_activation: {
        "title": "Depressão e isolamento",
        "description": "Sam afastou-se das suas atividades e duvida que algo vá mudar.",
        "patientProfile": "Sam tem 41 anos e divorciou-se há dois anos. Deixou de cozinhar, de fazer exercício e de ver os amigos. Dorme mal e tem dificuldades no trabalho. Está cético após duas experiências de terapia.",
        "openingMessage": "Passou mais uma semana e nada mudou. Não planeei atividades. Para quê, se vou sentir-me mal durante e depois?",
        "tags": [
          "depressão",
          "ativação comportamental",
          "desesperança"
        ]
      },
      ocd_reassurance: {
        "title": "Perturbação obsessivo-compulsiva e procura de garantias",
        "description": "Jordan receia uma contaminação depois de tocar no corrimão.",
        "patientProfile": "Jordan tem 22 anos e lava as mãos dezenas de vezes por dia. Os rituais de limpeza prejudicam os estudos. Teme contagiar alguém próximo e pede garantias repetidamente.",
        "openingMessage": "Toquei no corrimão ao entrar e já lavei as mãos três vezes. Pode garantir-me que saiu tudo e que está tudo bem?",
        "tags": [
          "POC",
          "procura de garantias",
          "exposição"
        ]
      },
      trauma_avoidance: {
        "title": "Dificuldade em falar do trauma",
        "description": "Riley compreende o evitamento, mas custa-lhe recordar o acidente.",
        "patientProfile": "Riley tem 38 anos e sofreu um acidente de viação há dois anos. Evita conduzir, tem pesadelos e está sempre em alerta no carro. Falar de teoria é mais fácil do que contar o que viveu.",
        "openingMessage": "Tenho lido muito sobre o trauma. Cada vez que falamos daquele dia fico com a mente em branco. Hoje podemos ficar só pela teoria?",
        "tags": [
          "trauma",
          "evitamento",
          "ritmo pessoal"
        ]
      },
      worry_rumination: {
        "title": "Preocupação persistente e ruminação",
        "description": "Dana aguarda resultados de uma análise de rotina e procura certezas.",
        "patientProfile": "Dana tem 45 anos e preocupa-se com a saúde, o dinheiro, os filhos e o emprego. Acredita que preocupar-se a ajuda a preparar-se. À noite imagina o pior e mal dorme.",
        "openingMessage": "Continuo à espera dos resultados. Se era uma análise de rotina, porque é que a médica a pediu? Há dias que procuro sintomas na internet e não consigo parar.",
        "tags": [
          "preocupação",
          "ruminação",
          "reestruturação cognitiva"
        ]
      },
    },
  },
};

export function trainingLanguage(locale) {
  const key = String(locale).toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(locales, key) ? key : 'en';
}

export function trainingScenarios(language) {
  const copy = locales[language];
  return SCENARIOS.map(item => ({
    ...item,
    ...copy.cases?.[item.id],
    language,
    languageName: copy.languageName,
    difficultyLabel: copy.difficulty[item.difficulty],
    privacy: copy.privacy,
  }));
}

export function resolveScenario(reference) {
  const legacy = !Object.hasOwn(reference, 'language');
  const language = legacy ? 'en' : reference.language;
  if (typeof language !== 'string' || !Object.hasOwn(locales, language)) return null;
  const item = trainingScenarios(language).find(entry => entry.id === reference.id);
  if (!item) return null;
  if (legacy) {
    // Older installations submitted the whole English card. Compare, never interpolate it.
    if (reference.description !== item.description || reference.patientProfile !== item.patientProfile ||
        reference.openingMessage !== item.openingMessage) return null;
  } else if (Object.keys(reference).some(key => key !== 'id' && key !== 'language')) {
    return null;
  }
  return item;
}
