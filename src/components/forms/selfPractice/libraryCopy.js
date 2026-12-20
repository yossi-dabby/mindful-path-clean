import { guideCards } from './guides/index.js';
import { problemSolvingCopy } from '../problemSolving/copy.js';

function problemTitle(locale) {
  const { one, two } = problemSolvingCopy[locale];
  return [one, two].join(' ');
}

export const libraryCopy = {
  "he": {
    "reflection": "שאלה למחשבה בהמשך  •  לבחירה",
    "back": "לספרייה",
    "badge": "חדש",
    "open": "פתיחת התרגול",
    "minutes": "דקות",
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
    "reflection": "Optional reflection for later",
    "back": "Library",
    "badge": "New",
    "open": "Open practice",
    "minutes": "min",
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
    "reflection": "Pregunta opcional para más adelante",
    "back": "Biblioteca",
    "badge": "Nuevo",
    "open": "Abrir práctica",
    "minutes": "min",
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
    "reflection": "Pour y réfléchir plus tard, si vous le souhaitez",
    "back": "Bibliothèque",
    "badge": "Nouveau",
    "open": "Ouvrir l’exercice",
    "minutes": "min",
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
    "reflection": "Zum Nachdenken für später, wenn Sie möchten",
    "back": "Bibliothek",
    "badge": "Neu",
    "open": "Übung öffnen",
    "minutes": "Min.",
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
    "reflection": "Una domanda facoltativa per dopo",
    "back": "Biblioteca",
    "badge": "Novità",
    "open": "Apri esercizio",
    "minutes": "min",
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
    "reflection": "Pergunta opcional para refletir mais tarde",
    "back": "Biblioteca",
    "badge": "Novo",
    "open": "Abrir prática",
    "minutes": "min",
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
