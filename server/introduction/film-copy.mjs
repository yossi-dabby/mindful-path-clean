// Each page uses the approved English recording. Only the explanatory copy
// and the default subtitles change when the visitor selects another language.
export const filmCopy = {
  en: {
    language: 'English', read: 'Read the transcript', fallback: 'Read the transcript for the full video text.',
    links: ['Watch the introduction · 1:11', 'Tour the app · 1:53', 'Watch a 34-second example'],
  },
  he: {
    language: 'עברית', read: 'לקריאת התמלול בעברית', fallback: 'אפשר לקרוא את התמלול המלא מתחת לסרטון.',
    audio: 'קריינות באנגלית · כתוביות בעברית',
    links: ['סרטון היכרות · 1:11', 'סיור באפליקציה · 1:53', 'דוגמה ב־34 שניות'],
    films: [
      ['היכרות · 1:11', 'מהי Mindful Path?', 'איך הערה על שקופית אחת הופכת למחשבה ״אני גרוע בזה״? נראה איך אפשר להפריד בין מה שקרה לבין הפרשנות שלנו ולבחור מה לעשות עכשיו.'],
      ['סיור מצולם · 1:53', 'בואו לסיור באפליקציה', 'מחר צריך להציג מצגת. נבדוק את מצב הרוח, נכיר את מאמן המחשבות ונעבור יחד מתרגיל קצר למטרה שאפשר לשמור.'],
      ['דוגמה מחיי היום־יום · 0:34', 'רגע לעצור', 'שלחתם הודעה לחבר והוא עדיין לא ענה. אולי אמרתם משהו לא בסדר? בדיקה קצרה ביומן המחשבות יכולה לעזור לכם לשקול הסבר נוסף.'],
    ],
  },
  es: {
    language: 'Español', read: 'Leer la transcripción', fallback: 'Lee el texto completo debajo del vídeo.',
    audio: 'Audio en inglés · Subtítulos en español',
    links: ['Ver introducción · 1:11', 'Recorrer la app · 1:53', 'Ver un ejemplo de 34 segundos'],
    films: [
      ['Introducción · 1:11', '¿Qué es Mindful Path?', '¿Cómo pasas de un comentario sobre una diapositiva a pensar «Esto se me da fatal»? Descubre cómo distinguir lo que ocurrió de tu interpretación y elegir el siguiente paso.'],
      ['Visita en vídeo · 1:53', 'Un recorrido por la app', 'Imagina que mañana tienes una presentación. Revisa tu estado de ánimo, explora el Coach de Pensamientos y sigue un ejercicio hasta definir una meta que puedas guardar.'],
      ['Ejemplo cotidiano · 0:34', 'Un momento para parar', 'Un amigo no te ha respondido. ¿Has dicho algo malo? Observa cómo te sientes y usa el Diario de pensamientos para explorar otra posibilidad.'],
    ],
  },
  fr: {
    language: 'Français', read: 'Lire la transcription', fallback: 'Vous trouverez le texte complet sous la vidéo.',
    audio: 'Audio en anglais · Sous-titres en français',
    links: ['Voir la présentation · 1:11', 'Visiter l’application · 1:53', 'Voir un exemple de 34 secondes'],
    films: [
      ['Présentation · 1:11', 'Qu’est-ce que Mindful Path ?', 'Comment une remarque sur une diapositive peut-elle vous faire douter de vos capacités ? Découvrez comment distinguer les faits de votre interprétation avant de choisir la suite.'],
      ['Visite en vidéo · 1:53', 'Découvrez l’application', 'Demain, vous faites un exposé. Faites le point sur votre humeur, découvrez le Coach de Pensées et suivez un exercice jusqu’à la création d’un objectif à enregistrer.'],
      ['Exemple du quotidien · 0:34', 'Un moment pour souffler', 'Un ami ne vous a pas répondu. Avez-vous dit un mot de trop ? Prenez un instant pour observer vos émotions et explorez une autre explication dans le journal des pensées.'],
    ],
  },
  de: {
    language: 'Deutsch', read: 'Transkript lesen', fallback: 'Den vollständigen Text finden Sie unter dem Video.',
    audio: 'Englischer Ton · Deutsche Untertitel',
    links: ['Einführung ansehen · 1:11', 'App-Rundgang · 1:53', 'Beispiel in 34 Sekunden ansehen'],
    films: [
      ['Einführung · 1:11', 'Was ist Mindful Path?', 'Wie wird aus einer Bemerkung zu einer Folie der Gedanke „Ich kann das einfach nicht“? Erfahren Sie, wie Sie das Geschehen von Ihrer Deutung trennen und den nächsten Schritt wählen können.'],
      ['Videorundgang · 1:53', 'Ein Rundgang durch die App', 'Morgen halten Sie einen Vortrag. Prüfen Sie Ihre Stimmung, lernen Sie den Gedanken-Coach kennen und folgen Sie einer Übung bis zu einem Ziel, das Sie speichern können.'],
      ['Alltagsbeispiel · 0:34', 'Kurz innehalten', 'Ein Freund hat noch nicht geantwortet. Haben Sie etwas Falsches gesagt? Ein kurzer Blick auf Ihre Stimmung und das Gedankentagebuch helfen Ihnen, eine andere Erklärung zu finden.'],
    ],
  },
  it: {
    language: 'Italiano', read: 'Leggi la trascrizione', fallback: 'Puoi leggere il testo completo sotto il video.',
    audio: 'Audio in inglese · Sottotitoli in italiano',
    links: ['Guarda l’introduzione · 1:11', 'Visita l’app · 1:53', 'Guarda un esempio di 34 secondi'],
    films: [
      ['Introduzione · 1:11', 'Che cos’è Mindful Path?', 'Come si passa da un commento su una slide al pensiero «Non sono capace»? Scopri come distinguere ciò che è successo dalla tua interpretazione e scegliere il prossimo passo.'],
      ['Tour video · 1:53', 'Un giro nell’app', 'Immagina di avere una presentazione domani. Osserva il tuo umore, scopri il Coach dei Pensieri e segui un esercizio fino a definire un obiettivo da salvare.'],
      ['Esempio quotidiano · 0:34', 'Un momento di pausa', 'Un amico non ti ha risposto. Hai detto qualcosa di sbagliato? Nota come ti senti e prova a esplorare un’altra possibilità nel Diario dei pensieri.'],
    ],
  },
  pt: {
    language: 'Português', read: 'Ler a transcrição', fallback: 'Pode ler o texto completo abaixo do vídeo.',
    audio: 'Áudio em inglês · Legendas em português',
    links: ['Ver a introdução · 1:11', 'Visitar a aplicação · 1:53', 'Ver um exemplo de 34 segundos'],
    films: [
      ['Introdução · 1:11', 'O que é o Mindful Path?', 'Como é que um comentário sobre um slide se transforma em «Não tenho jeito para isto»? Veja como separar o que aconteceu da sua interpretação e escolher o próximo passo.'],
      ['Visita em vídeo · 1:53', 'Conheça a aplicação', 'Imagine que tem uma apresentação amanhã. Avalie o seu humor, conheça o Coach de Pensamentos e acompanhe um exercício até definir um objetivo que pode guardar.'],
      ['Exemplo do dia a dia · 0:34', 'Um momento de pausa', 'Um amigo ainda não respondeu. Disse algo de errado? Repare no que sente e use o Diário de Pensamentos para explorar outra explicação.'],
    ],
  },
};
