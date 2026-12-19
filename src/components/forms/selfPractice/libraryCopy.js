import { guideCards } from './guides/index.js';
import { problemSolvingCopy } from '../problemSolving/copy.js';

function problemTitle(locale) {
  const { one, two } = problemSolvingCopy[locale];
  return [one, two].join(' ');
}

export const libraryCopy = {
  "he": {
    "back": "לספרייה",
    "preview": "הצצה לתרגול",
    "badge": "חדש",
    "open": "פתיחת התרגול",
    "minutes": "דקות",
    "steps": "צעדי התרגול",
    "example": "דוגמה מהיום־יום",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('he'),
        "goal": "לבחון שתי דרכים לפתרון בעיה ולבחור מה לנסות קודם."
      },
      {
        "id": "start",
        "title": "איך מתחילים משימה?",
        "goal": "לפרק משימה גדולה לצעד ראשון של שתי דקות."
      },
      {
        "id": "time",
        "title": "זמן עם מרווח לנשימה",
        "goal": "לתכנן את הזמן ולהשאיר מקום לשינויים.",
        "example": "יש לי חצי שעה לקניות. אקדיש חמש דקות לרשימה, עשרים לקנייה וחמש לעיכובים. אם אתעכב, אקנה רק את הדרוש להיום.",
        "questions": [
          "מה חשוב לסיים, וכמה זמן עומד לרשותי?",
          "מהם שלבי המשימה וכמה זמן אקצה לכל שלב?",
          "כמה זמן אשאיר להפסקה או לעיכוב?",
          "על מה אוכל לוותר הפעם אם התכנון ישתנה?"
        ]
      },
      {
        "id": "enjoy",
        "title": "פעילות קטנה שעושה לי טוב",
        "goal": "למצוא זמן למשהו שאוהבים, גם ביום עמוס.",
        "example": "אני רוצה לחזור לקרוא. אחרי ארוחת הערב אקרא עמוד אחד בכורסה. אם הערב יהיה עמוס, אקרא פסקה אחת.",
        "questions": [
          "איזו פעילות הייתי רוצה להחזיר ליום שלי?",
          "מהי הגרסה הקטנה ביותר שעדיין מהנה עבורי?",
          "איפה ומתי אוכל לשלב אותה בשגרה?",
          "אחרי הניסיון, מה ארצה לשמור או לשנות בפעם הבאה?"
        ]
      },
      {
        "id": "listen",
        "title": "האם הבנתי נכון?",
        "goal": "להפריד בין מה שנאמר לבין הפירוש שנתתי למילים.",
        "example": "חבר כתב ״נדבר אחר כך״. חשבתי שהוא כועס, אבל ייתכן שהוא עסוק. אם מתאים לי לברר, אוכל לשאול ״מתי נוח לך לדבר?״",
        "questions": [
          "בשיחה רגועה או בדוגמה דמיונית, מה נאמר בפועל?",
          "איזו משמעות הוספתי למילים האלה?",
          "איזה פירוש נוסף ייתכן?",
          "אם נוח ובטוח לברר, איזו שאלה אוכל לשאול כדי להבין טוב יותר?"
        ]
      },
      {
        "id": "values",
        "title": "מה חשוב לי היום?",
        "goal": "לבחור פעולה קטנה שמבטאת ערך שחשוב לי.",
        "example": "סקרנות חשובה לי. בהפסקה אקרא על צמח שמעניין אותי. אם הזמן קצר, אכתוב שאלה שאוכל לחקור בהמשך.",
        "questions": [
          "איזה ערך חשוב לי היום, למשל סקרנות, נדיבות או יצירתיות?",
          "איזו פעולה תוכל לבטא אותו היום?",
          "מה מתאים לזמן ולכוחות שיש לי, ומה החלופה הקטנה יותר?",
          "בסיום, באיזה אופן הפעולה ביטאה את מה שחשוב לי?"
        ]
      },
      ...guideCards('he'),
    ],
    "start": {
      "sub": "כבר יש משימה בראש? נבחר פעולה שאפשר לעשות בשתי דקות, ונחליט מה יעזור להתחיל.",
      "task": "המשימה שלי",
      "action": "בשתי הדקות הראשונות",
      "prep": "מה להכין מראש",
      "when": "מתי אתחיל?",
      "small": "מהו צעד קטן עוד יותר? (לא חובה)",
      "backup": "אם זה עדיין גדול עליי",
      "skip": "דילוג",
      "q1": "איזו משימה הייתי רוצה להתחיל?",
      "q2": "מה אפשר לעשות בשתי הדקות הראשונות?",
      "q3": "מה יעזור לי להתחיל?",
      "q4": "מתי אתחיל?",
      "help1": "בחרו משימה אחת שמחכה לכם. מספיק לתאר אותה בכמה מילים.",
      "help2": "נסו לבחור פעולה אחת שאפשר לסיים בשתי דקות, גם אם כל המשימה תיקח יותר זמן.",
      "help3": "אולי חפץ בהישג יד, מקום פנוי או כמה דקות של שקט. אפשר גם לדלג.",
      "help4": "בחרו רגע ברור ביום. אפשר להכין גם גרסה קטנה יותר ליום עמוס.",
      "example1": "לסדר את שולחן העבודה",
      "example2": "אכניס שלושה דפים לתיקייה.",
      "example3": "אניח תיקייה ריקה על השולחן.",
      "example4": "מחר אחרי הקפה של הבוקר",
      "example5": "אכניס רק דף אחד.",
      "success": "נשאר לי רק להתחיל",
      "required": "כתבו תשובה קצרה כדי להמשיך.",
      "chat": "הכנת הודעה למאמן",
      "subtitle": "רוצה לנסות קודם צעד קטן. אפשר לחשוב יחד איך להקל על ההתחלה?",
      "openChat": "פתיחת המאמן",
      "paste": "העתיקו את ההודעה והדביקו אותה בעצמכם בשיחה הרצויה. פתיחת המאמן תסיים את התרגול."
    }
  },
  "en": {
    "back": "Library",
    "preview": "Preview practice",
    "badge": "New",
    "open": "Open practice",
    "minutes": "min",
    "steps": "Practice steps",
    "example": "An everyday example",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('en'),
        "goal": "Pick a practical way to tackle a small everyday problem."
      },
      {
        "id": "start",
        "title": "Getting started on a task",
        "goal": "Turn a big task into an easy first action."
      },
      {
        "id": "time",
        "title": "A plan with time to spare",
        "goal": "Make a plan that leaves room for change.",
        "example": "I have half an hour to shop. I’ll allow five minutes for my list, twenty for shopping and five for delays. If time runs short, I’ll buy only what I need today.",
        "questions": [
          "What needs to get done, and how much time do I have?",
          "What are the steps, and how long will I allow for each?",
          "How much time will I set aside for a break or delay?",
          "If things change, what can wait until another day?"
        ]
      },
      {
        "id": "enjoy",
        "title": "A little time for something I enjoy",
        "goal": "Make space for a favourite activity in an ordinary day.",
        "example": "I’d like to read again. After dinner, I’ll read one page in my armchair. On a busy evening, one paragraph will do.",
        "questions": [
          "What would I like to bring back into my day?",
          "What is the smallest version I would still enjoy?",
          "Where and when could I fit it into my routine?",
          "After trying it, what would I keep or change next time?"
        ]
      },
      {
        "id": "listen",
        "title": "Did I understand that correctly?",
        "goal": "Separate what I heard from what I thought it meant.",
        "example": "A friend wrote, “Let’s talk later.” I thought they were upset, but they might be busy. If I want to check, I could ask, “When would be a good time to talk?”",
        "questions": [
          "In a calm or imaginary conversation, what was actually said?",
          "What meaning did I add to those words?",
          "What is another possible interpretation?",
          "If it feels safe and comfortable, what open question could I ask?"
        ]
      },
      {
        "id": "values",
        "title": "What matters to me today?",
        "goal": "Choose a small action that reflects a personal value.",
        "example": "Curiosity matters to me. During my break, I’ll read about a plant I like. If time is short, I’ll jot down a question to explore later.",
        "questions": [
          "Which value matters to me today, such as curiosity, kindness or creativity?",
          "What could I do today to express it?",
          "What fits my time and energy, and what would be a smaller alternative?",
          "Afterwards, how did my action reflect what matters to me?"
        ]
      },
      ...guideCards('en'),
    ],
    "start": {
      "sub": "Have a task in mind? Pick something you can do in two minutes and decide what would make it easier to start.",
      "task": "My task",
      "action": "My first two minutes",
      "prep": "What to prepare",
      "when": "When will I start?",
      "small": "An even smaller step (optional)",
      "backup": "If that feels too big",
      "skip": "Skip",
      "q1": "Which task would I like to start?",
      "q2": "What could I do in the first two minutes?",
      "q3": "What could I prepare to make starting easier?",
      "q4": "When will I start?",
      "help1": "Pick one task you’ve been putting off. A few words are enough.",
      "help2": "Choose one action you can finish in two minutes, even if the whole task takes longer.",
      "help3": "A clear space, something within reach, or a little quiet might help. You can skip this step.",
      "help4": "Pick a specific moment in your day. You can also plan a smaller version for a busy day.",
      "example1": "Tidy my desk",
      "example2": "I’ll file three sheets in a folder.",
      "example3": "I’ll put an empty folder on my desk.",
      "example4": "Tomorrow after my morning coffee",
      "example5": "I’ll file just one sheet.",
      "success": "Ready to start",
      "required": "Write a short answer to continue.",
      "chat": "Draft a message to the coach",
      "subtitle": "I’d like to try a small step. Can we think about how to get started?",
      "openChat": "Open coach",
      "paste": "Copy the message and paste it into the conversation of your choice. Opening the coach ends this practice."
    }
  },
  "es": {
    "back": "Biblioteca",
    "preview": "Vista previa",
    "badge": "Nuevo",
    "open": "Abrir práctica",
    "minutes": "min",
    "steps": "Pasos de la práctica",
    "example": "Un ejemplo cotidiano",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('es'),
        "goal": "Elige una forma práctica de resolver un pequeño problema cotidiano."
      },
      {
        "id": "start",
        "title": "Cómo empezar una tarea",
        "goal": "Convierte una tarea grande en una acción sencilla."
      },
      {
        "id": "time",
        "title": "Un plan con margen",
        "goal": "Organiza el tiempo y deja espacio para los cambios.",
        "example": "Tengo media hora para hacer la compra. Reservo cinco minutos para la lista, veinte para comprar y cinco para imprevistos. Si me retraso, compraré solo lo necesario para hoy.",
        "questions": [
          "¿Qué necesito terminar y cuánto tiempo tengo?",
          "¿Cuáles son los pasos y cuánto tiempo dedicaré a cada uno?",
          "¿Qué margen dejaré para descansar o para imprevistos?",
          "Si el plan cambia, ¿qué puedo dejar para otro día?"
        ]
      },
      {
        "id": "enjoy",
        "title": "Un rato para algo que disfruto",
        "goal": "Busca un hueco en tu día para una actividad que te guste.",
        "example": "Quiero volver a leer. Después de cenar, leeré una página en mi sillón. Si tengo poco tiempo, bastará con un párrafo.",
        "questions": [
          "¿Qué actividad me gustaría recuperar?",
          "¿Cuál es la versión más breve que aún disfrutaría?",
          "¿Dónde y cuándo podría incorporarla a mi rutina?",
          "Después de probarla, ¿qué mantendría o cambiaría la próxima vez?"
        ]
      },
      {
        "id": "listen",
        "title": "¿Lo he entendido bien?",
        "goal": "Distingue lo que has oído de tu interpretación.",
        "example": "Un amigo escribió «Hablamos luego». Pensé que estaba molesto, pero quizá está ocupado. Si quiero aclararlo, puedo preguntar «¿Cuándo te viene bien hablar?».",
        "questions": [
          "En una conversación tranquila o imaginaria, ¿qué se dijo exactamente?",
          "¿Qué significado añadí a esas palabras?",
          "¿Qué otra explicación podría haber?",
          "Si me siento a gusto y a salvo, ¿qué pregunta abierta podría hacer?"
        ]
      },
      {
        "id": "values",
        "title": "¿Qué me importa hoy?",
        "goal": "Elige una acción pequeña que refleje un valor personal.",
        "example": "Valoro la curiosidad. En el descanso leeré sobre una planta que me interesa. Si tengo poco tiempo, anotaré una pregunta para explorarla después.",
        "questions": [
          "¿Qué valor me importa hoy, por ejemplo, la curiosidad, la generosidad o la creatividad?",
          "¿Cómo podría expresarlo hoy con una acción?",
          "¿Qué se ajusta a mi tiempo y energía? ¿Qué alternativa más pequeña tengo?",
          "Al terminar, ¿cómo reflejó mi acción lo que me importa?"
        ]
      },
      ...guideCards('es'),
    ],
    "start": {
      "sub": "Piensa en una tarea. Elige algo que puedas hacer en dos minutos y decide qué te ayudaría a empezar.",
      "task": "Mi tarea",
      "action": "Mis primeros dos minutos",
      "prep": "Qué preparar",
      "when": "¿Cuándo empezaré?",
      "small": "Un paso aún más pequeño (opcional)",
      "backup": "Si aún es demasiado",
      "skip": "Saltar",
      "q1": "¿Qué tarea me gustaría empezar?",
      "q2": "¿Qué puedo hacer en los dos primeros minutos?",
      "q3": "¿Qué puedo preparar para que sea más fácil empezar?",
      "q4": "¿Cuándo empezaré?",
      "help1": "Elige una tarea pendiente. Basta con unas palabras.",
      "help2": "Elige una acción que puedas terminar en dos minutos, aunque la tarea lleve más tiempo.",
      "help3": "Quizá te ayude tener algo a mano, espacio o un poco de silencio. Puedes saltar este paso.",
      "help4": "Elige un momento concreto del día. Puedes prever un paso menor para un día ajetreado.",
      "example1": "Ordenar mi escritorio",
      "example2": "Guardaré tres hojas en una carpeta.",
      "example3": "Pondré una carpeta vacía en la mesa.",
      "example4": "Mañana después del café",
      "example5": "Guardaré solo una hoja.",
      "success": "Todo listo para empezar",
      "required": "Escribe una respuesta breve para continuar.",
      "chat": "Preparar un mensaje para el coach",
      "subtitle": "Quiero probar con un paso pequeño. ¿Podemos pensar en cómo empezar?",
      "openChat": "Abrir el coach",
      "paste": "Copia el mensaje y pégalo en la conversación que elijas. Al abrir el coach finalizará esta práctica."
    }
  },
  "fr": {
    "back": "Bibliothèque",
    "preview": "Aperçu",
    "badge": "Nouveau",
    "open": "Ouvrir l’exercice",
    "minutes": "min",
    "steps": "Étapes de l’exercice",
    "example": "Un exemple du quotidien",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('fr'),
        "goal": "Choisissez une façon concrète de résoudre un petit problème du quotidien."
      },
      {
        "id": "start",
        "title": "Commencer une tâche",
        "goal": "Transformez une tâche importante en une première action simple."
      },
      {
        "id": "time",
        "title": "Un planning avec de la marge",
        "goal": "Organisez votre temps en prévoyant les imprévus.",
        "example": "J’ai une demi-heure pour les courses. Je prévois cinq minutes pour la liste, vingt pour les achats et cinq de marge. En cas de retard, je me limiterai au nécessaire pour aujourd’hui.",
        "questions": [
          "Que dois-je terminer et de combien de temps est-ce que je dispose ?",
          "Quelles sont les étapes et combien de temps prévoir pour chacune ?",
          "Quelle marge garder pour une pause ou un retard ?",
          "Si le programme change, que puis-je remettre à plus tard ?"
        ]
      },
      {
        "id": "enjoy",
        "title": "Un moment pour ce qui me plaît",
        "goal": "Faites une place à une activité que vous aimez.",
        "example": "J’aimerais reprendre la lecture. Après le dîner, je lirai une page dans mon fauteuil. Si la soirée est chargée, un paragraphe suffira.",
        "questions": [
          "Quelle activité aimerais-je retrouver au quotidien ?",
          "Quelle version courte me ferait encore plaisir ?",
          "Où et quand puis-je l’intégrer à ma routine ?",
          "Après cet essai, que garder ou changer la prochaine fois ?"
        ]
      },
      {
        "id": "listen",
        "title": "Ai-je bien compris ?",
        "goal": "Distinguez les mots entendus du sens que vous leur prêtez.",
        "example": "Un ami a écrit « On se parle plus tard ». Je l’ai cru contrarié, mais il est peut-être occupé. Si je souhaite vérifier, je peux demander « Quand pourrais-tu en parler ? ».",
        "questions": [
          "Dans une conversation calme ou imaginaire, quels mots ont été prononcés ?",
          "Quel sens ai-je donné à ces mots ?",
          "Quelle autre interprétation est possible ?",
          "Si je me sens à l’aise et en sécurité, quelle question ouverte pourrais-je poser ?"
        ]
      },
      {
        "id": "values",
        "title": "Qu’est-ce qui compte pour moi aujourd’hui ?",
        "goal": "Choisissez une petite action qui reflète une valeur personnelle.",
        "example": "La curiosité compte pour moi. Pendant ma pause, je lirai un article sur une plante. Si je manque de temps, je noterai une question à explorer plus tard.",
        "questions": [
          "Quelle valeur compte pour moi aujourd’hui, par exemple la curiosité, la générosité ou la créativité ?",
          "Comment puis-je l’exprimer aujourd’hui par une action ?",
          "Que puis-je faire avec le temps et l’énergie dont je dispose ? Quelle version plus simple envisager ?",
          "Après coup, comment cette action a-t-elle reflété ce qui compte pour moi ?"
        ]
      },
      ...guideCards('fr'),
    ],
    "start": {
      "sub": "Une tâche en tête ? Choisissez un geste de deux minutes et voyez ce qui faciliterait le début.",
      "task": "Ma tâche",
      "action": "Mes deux premières minutes",
      "prep": "À préparer",
      "when": "Quand commencer ?",
      "small": "Une étape encore plus simple (facultatif)",
      "backup": "Si c’est encore trop",
      "skip": "Passer",
      "q1": "Quelle tâche ai-je envie de commencer ?",
      "q2": "Que puis-je faire pendant les deux premières minutes ?",
      "q3": "Que puis-je préparer pour démarrer plus facilement ?",
      "q4": "Quand commencer ?",
      "help1": "Choisissez une tâche en attente. Quelques mots suffisent.",
      "help2": "Choisissez une action réalisable en deux minutes, même si la tâche entière prend plus de temps.",
      "help3": "Un objet à portée de main, un espace libre ou du calme ? Vous pouvez passer cette étape.",
      "help4": "Choisissez un moment précis. Pour une journée chargée, prévoyez aussi une version plus simple.",
      "example1": "Ranger mon bureau",
      "example2": "Je classerai trois feuilles dans une chemise.",
      "example3": "Je poserai une chemise vide sur le bureau.",
      "example4": "Demain après le café du matin",
      "example5": "Je classerai une seule feuille.",
      "success": "Tout est prêt pour commencer",
      "required": "Écrivez une réponse courte pour continuer.",
      "chat": "Préparer un message au coach",
      "subtitle": "J’aimerais faire un petit pas. Comment faciliter le démarrage ?",
      "openChat": "Ouvrir le coach",
      "paste": "Copiez le message et collez-le dans la conversation de votre choix. Ouvrir le coach met fin à cet exercice."
    }
  },
  "de": {
    "back": "Bibliothek",
    "preview": "Vorschau",
    "badge": "Neu",
    "open": "Übung öffnen",
    "minutes": "Min.",
    "steps": "Übungsschritte",
    "example": "Beispiel aus dem Alltag",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('de'),
        "goal": "Wählen Sie einen praktischen Weg für ein kleines Alltagsproblem."
      },
      {
        "id": "start",
        "title": "Mit einer Aufgabe anfangen",
        "goal": "Machen Sie aus einer großen Aufgabe einen einfachen ersten Schritt."
      },
      {
        "id": "time",
        "title": "Ein Plan mit Zeitpuffer",
        "goal": "Planen Sie eine Aufgabe mit Spielraum für Änderungen.",
        "example": "Ich habe eine halbe Stunde für den Einkauf. Fünf Minuten für die Liste, zwanzig für den Einkauf und fünf als Puffer. Wird es knapp, kaufe ich nur das Nötigste für heute.",
        "questions": [
          "Was muss fertig werden und wie viel Zeit habe ich?",
          "Welche Schritte sind nötig und wie viel Zeit plane ich jeweils ein?",
          "Wie viel Zeit lasse ich für eine Pause oder Verzögerung frei?",
          "Was kann ich verschieben, wenn sich der Plan ändert?"
        ]
      },
      {
        "id": "enjoy",
        "title": "Zeit für etwas, das mir Freude macht",
        "goal": "Finden Sie Platz für eine Lieblingsbeschäftigung.",
        "example": "Ich möchte wieder lesen. Nach dem Abendessen lese ich im Sessel eine Seite. Ist wenig Zeit, genügt ein Absatz.",
        "questions": [
          "Was möchte ich wieder in meinen Alltag aufnehmen?",
          "Welche kurze Variante würde mir noch Freude machen?",
          "Wo und wann passt sie in meinen Tagesablauf?",
          "Was möchte ich nach dem Ausprobieren beibehalten oder ändern?"
        ]
      },
      {
        "id": "listen",
        "title": "Habe ich das richtig verstanden?",
        "goal": "Unterscheiden Sie den Wortlaut von Ihrer eigenen Deutung.",
        "example": "Ein Freund schrieb, wir könnten später reden. Ich dachte, er sei verärgert. Vielleicht hat er gerade viel zu tun. Ich könnte fragen, wann es ihm passen würde.",
        "questions": [
          "Was wurde in einem ruhigen oder erfundenen Gespräch genau gesagt?",
          "Welche Bedeutung habe ich den Worten gegeben?",
          "Welche andere Deutung ist möglich?",
          "Wenn ich mich sicher und wohl fühle, welche offene Frage könnte ich stellen?"
        ]
      },
      {
        "id": "values",
        "title": "Was ist mir heute wichtig?",
        "goal": "Wählen Sie eine kleine Handlung, die zu einem persönlichen Wert passt.",
        "example": "Neugier ist mir wichtig. In der Pause lese ich über eine interessante Pflanze. Ist die Zeit knapp, notiere ich eine Frage für später.",
        "questions": [
          "Welcher Wert ist mir heute wichtig, etwa Neugier, Großzügigkeit oder Kreativität?",
          "Mit welcher Handlung könnte ich ihn heute ausdrücken?",
          "Was passt zu meiner Zeit und Kraft? Welche kleinere Alternative gibt es?",
          "Wie hat meine Handlung gezeigt, was mir wichtig ist?"
        ]
      },
      ...guideCards('de'),
    ],
    "start": {
      "sub": "Welche Aufgabe steht an? Wählen Sie einen Schritt von zwei Minuten und überlegen Sie, was den Einstieg erleichtert.",
      "task": "Meine Aufgabe",
      "action": "Die ersten zwei Minuten",
      "prep": "Zur Vorbereitung",
      "when": "Wann fange ich an?",
      "small": "Ein noch kleinerer Schritt (optional)",
      "backup": "Falls das noch zu viel ist",
      "skip": "Überspringen",
      "q1": "Welche Aufgabe möchte ich angehen?",
      "q2": "Was kann ich in den ersten zwei Minuten tun?",
      "q3": "Was kann ich vorbereiten, damit der Einstieg leichter fällt?",
      "q4": "Wann fange ich an?",
      "help1": "Wählen Sie eine anstehende Aufgabe. Ein paar Worte reichen.",
      "help2": "Wählen Sie eine Handlung, die Sie in zwei Minuten abschließen können, auch wenn die ganze Aufgabe mehr Zeit braucht.",
      "help3": "Ein bisschen Platz, ein Gegenstand in Reichweite oder etwas Ruhe? Sie können diesen Schritt überspringen.",
      "help4": "Wählen Sie einen konkreten Zeitpunkt. Planen Sie für volle Tage auch einen kleineren Schritt ein.",
      "example1": "Meinen Schreibtisch aufräumen",
      "example2": "Ich lege drei Blätter in eine Mappe.",
      "example3": "Ich lege eine leere Mappe auf den Tisch.",
      "example4": "Morgen nach dem ersten Kaffee",
      "example5": "Ich lege nur ein Blatt ab.",
      "success": "Bereit zum Start",
      "required": "Schreiben Sie eine kurze Antwort, um fortzufahren.",
      "chat": "Nachricht an den Coach entwerfen",
      "subtitle": "Ich möchte einen kleinen Schritt ausprobieren. Wie könnte mir der Einstieg leichter fallen?",
      "openChat": "Coach öffnen",
      "paste": "Kopieren Sie die Nachricht und fügen Sie sie in das gewünschte Gespräch ein. Wenn Sie den Coach öffnen, endet diese Übung."
    }
  },
  "it": {
    "back": "Biblioteca",
    "preview": "Anteprima",
    "badge": "Novità",
    "open": "Apri esercizio",
    "minutes": "min",
    "steps": "Passaggi dell’esercizio",
    "example": "Un esempio quotidiano",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('it'),
        "goal": "Scegli un modo pratico per risolvere un piccolo problema quotidiano."
      },
      {
        "id": "start",
        "title": "Iniziare un compito",
        "goal": "Trasforma un compito impegnativo in un primo gesto semplice."
      },
      {
        "id": "time",
        "title": "Un piano con un po’ di margine",
        "goal": "Organizza il tempo lasciando spazio agli imprevisti.",
        "example": "Ho mezz’ora per fare la spesa. Dedico cinque minuti alla lista, venti agli acquisti e cinque agli imprevisti. Se faccio tardi, comprerò solo il necessario per oggi.",
        "questions": [
          "Che cosa devo finire e quanto tempo ho?",
          "Quali sono i passaggi e quanto tempo dedicherò a ognuno?",
          "Quanto tempo lascerò per una pausa o un ritardo?",
          "Se il programma cambia, che cosa posso rimandare?"
        ]
      },
      {
        "id": "enjoy",
        "title": "Tempo per qualcosa che mi piace",
        "goal": "Trova un momento per un’attività che ti piace.",
        "example": "Vorrei tornare a leggere. Dopo cena leggerò una pagina in poltrona. Se la serata è piena, basterà un paragrafo.",
        "questions": [
          "Quale attività vorrei riprendere?",
          "Qual è la versione più breve che mi darebbe comunque piacere?",
          "Dove e quando potrei inserirla nella mia giornata?",
          "Dopo questa prova, che cosa terrei o cambierei la prossima volta?"
        ]
      },
      {
        "id": "listen",
        "title": "Ho capito bene?",
        "goal": "Distingui le parole che hai sentito dal significato che hai dato loro.",
        "example": "Un amico ha scritto «Parliamo dopo». Ho pensato che fosse arrabbiato, ma forse è occupato. Se voglio chiarire, posso chiedere «Quando ti andrebbe di parlare?».",
        "questions": [
          "In una conversazione tranquilla o immaginaria, quali parole sono state dette?",
          "Che significato ho dato a quelle parole?",
          "Quale altra interpretazione è possibile?",
          "Se mi sento a mio agio e al sicuro, quale domanda aperta potrei fare?"
        ]
      },
      {
        "id": "values",
        "title": "Che cosa conta per me oggi?",
        "goal": "Scegli una piccola azione che rispecchi un valore personale.",
        "example": "Per me la curiosità è importante. Durante la pausa leggerò qualcosa su una pianta. Se ho poco tempo, annoterò una domanda da approfondire più tardi.",
        "questions": [
          "Quale valore conta per me oggi, ad esempio curiosità, generosità o creatività?",
          "Con quale azione potrei esprimerlo oggi?",
          "Che cosa posso fare con il tempo e le energie disponibili? Qual è l’alternativa più semplice?",
          "In che modo la mia azione ha rispecchiato ciò che conta per me?"
        ]
      },
      ...guideCards('it'),
    ],
    "start": {
      "sub": "Hai in mente un compito? Scegli un’azione da due minuti e decidi cosa può aiutarti a iniziare.",
      "task": "Il mio compito",
      "action": "I primi due minuti",
      "prep": "Cosa preparare",
      "when": "Quando inizierò?",
      "small": "Un passo ancora più piccolo (facoltativo)",
      "backup": "Se fosse ancora troppo",
      "skip": "Salta",
      "q1": "Quale compito vorrei iniziare?",
      "q2": "Che cosa posso fare nei primi due minuti?",
      "q3": "Che cosa posso preparare per iniziare più facilmente?",
      "q4": "Quando inizierò?",
      "help1": "Scegli un compito in sospeso. Bastano poche parole.",
      "help2": "Scegli un’azione che puoi completare in due minuti, anche se il compito richiede più tempo.",
      "help3": "Un oggetto a portata di mano, uno spazio libero o un po’ di silenzio? Puoi saltare questo passaggio.",
      "help4": "Scegli un momento preciso. Puoi anche prevedere un passo più piccolo per una giornata intensa.",
      "example1": "Riordinare la scrivania",
      "example2": "Metterò tre fogli in una cartellina.",
      "example3": "Metterò una cartellina vuota sul tavolo.",
      "example4": "Domani dopo il caffè del mattino",
      "example5": "Metterò via un solo foglio.",
      "success": "È il momento di iniziare",
      "required": "Scrivi una risposta breve per proseguire.",
      "chat": "Prepara un messaggio al coach",
      "subtitle": "Vorrei provare un piccolo passo. Come posso rendere più semplice l’inizio?",
      "openChat": "Apri il coach",
      "paste": "Copia il messaggio e incollalo nella conversazione che preferisci. Aprendo il coach terminerai questo esercizio."
    }
  },
  "pt": {
    "back": "Biblioteca",
    "preview": "Ver prévia",
    "badge": "Novo",
    "open": "Abrir prática",
    "minutes": "min",
    "steps": "Etapas da prática",
    "example": "Um exemplo do dia a dia",
    "cards": [
      {
        "id": "solve",
        "title": problemTitle('pt'),
        "goal": "Escolha uma forma prática de resolver um pequeno problema do dia a dia."
      },
      {
        "id": "start",
        "title": "Como começar uma tarefa",
        "goal": "Transforme uma tarefa grande em uma primeira ação simples."
      },
      {
        "id": "time",
        "title": "Um plano com tempo de sobra",
        "goal": "Planeje uma tarefa deixando espaço para imprevistos.",
        "example": "Tenho meia hora para fazer compras. Vou reservar cinco minutos para a lista, vinte para as compras e cinco para imprevistos. Se houver atraso, comprarei só o necessário para hoje.",
        "questions": [
          "O que preciso terminar e quanto tempo tenho?",
          "Quais são as etapas e quanto tempo vou reservar para cada uma?",
          "Quanto tempo vou deixar para uma pausa ou um atraso?",
          "Se o plano mudar, o que posso deixar para outro dia?"
        ]
      },
      {
        "id": "enjoy",
        "title": "Um tempo para algo que eu gosto de fazer",
        "goal": "Encontre espaço no dia para uma atividade prazerosa.",
        "example": "Quero voltar a ler. Depois do jantar, vou ler uma página na poltrona. Se a noite estiver corrida, um parágrafo já basta.",
        "questions": [
          "Que atividade gostaria de retomar?",
          "Qual é a versão mais curta que ainda me daria prazer?",
          "Onde e quando posso encaixá-la na rotina?",
          "Depois de experimentar, o que quero manter ou mudar na próxima vez?"
        ]
      },
      {
        "id": "listen",
        "title": "Será que entendi bem?",
        "goal": "Separe o que ouviu da interpretação que fez.",
        "example": "Um amigo escreveu “Falamos depois”. Pensei que ele estivesse chateado, mas talvez esteja ocupado. Se eu quiser esclarecer, posso perguntar “Qual é um bom horário para conversar?”.",
        "questions": [
          "Em uma conversa tranquila ou imaginária, o que foi dito de fato?",
          "Que sentido dei a essas palavras?",
          "Que outra interpretação seria possível?",
          "Se eu sentir segurança e conforto, que pergunta aberta posso fazer?"
        ]
      },
      {
        "id": "values",
        "title": "O que importa para mim hoje?",
        "goal": "Escolha uma pequena ação que expresse um valor pessoal.",
        "example": "A curiosidade é importante para mim. Na pausa, vou ler sobre uma planta que me interessa. Se faltar tempo, vou anotar uma pergunta para pesquisar depois.",
        "questions": [
          "Que valor é importante para mim hoje, como curiosidade, generosidade ou criatividade?",
          "Que ação pode expressar esse valor hoje?",
          "O que cabe no meu tempo e na minha energia? Qual seria uma alternativa menor?",
          "Ao terminar, como a ação refletiu o que importa para mim?"
        ]
      },
      ...guideCards('pt'),
    ],
    "start": {
      "sub": "Pensou em uma tarefa? Escolha uma ação de dois minutos e veja o que pode facilitar o começo.",
      "task": "Minha tarefa",
      "action": "Os dois primeiros minutos",
      "prep": "O que preparar",
      "when": "Quando vou começar?",
      "small": "Um passo ainda menor (opcional)",
      "backup": "Se ainda for demais",
      "skip": "Pular",
      "q1": "Qual tarefa eu gostaria de começar?",
      "q2": "O que posso fazer nos primeiros dois minutos?",
      "q3": "O que posso preparar para facilitar o início?",
      "q4": "Quando vou começar?",
      "help1": "Escolha uma tarefa pendente. Bastam algumas palavras.",
      "help2": "Escolha uma ação que consiga terminar em dois minutos, mesmo que a tarefa inteira demore mais.",
      "help3": "Um objeto à mão, um espaço livre ou um pouco de silêncio? Você pode pular esta etapa.",
      "help4": "Escolha um momento específico do dia. Você também pode pensar em um passo menor para um dia corrido.",
      "example1": "Organizar minha mesa",
      "example2": "Vou colocar três folhas em uma pasta.",
      "example3": "Vou colocar uma pasta vazia sobre a mesa.",
      "example4": "Amanhã depois do café da manhã",
      "example5": "Vou guardar só uma folha.",
      "success": "Tudo pronto para começar",
      "required": "Escreva uma resposta curta para continuar.",
      "chat": "Preparar mensagem para o coach",
      "subtitle": "Quero tentar um passo pequeno. Como posso facilitar o começo?",
      "openChat": "Abrir o coach",
      "paste": "Copie a mensagem e cole na conversa que escolher. Ao abrir o coach, esta prática será encerrada."
    }
  }
};
