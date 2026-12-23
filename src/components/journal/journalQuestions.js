import { normalizeAppLocale } from '../i18n/appLocale.js';

// Five prompts in the order of the existing rich text fields. Only the
// built-in templates use these prompts. Custom templates keep their own text.
const questions = {
  gratitude: {
    en: ['What moment are you grateful for today?', 'What did you appreciate about it?', 'Which detail would you like to remember?', 'Who or what helped make this possible?', 'How could you express your gratitude?'],
    he: ['על איזה רגע היום היית רוצה להודות?', 'מה היה יקר לך ברגע הזה?', 'איזה פרט קטן היית רוצה לזכור?', 'מי או מה עזר לרגע הזה לקרות?', 'איך אפשר להביע את התודה שלך?'],
    es: ['¿Qué momento de hoy agradeces?', '¿Qué valoraste de ese momento?', '¿Qué detalle te gustaría recordar?', '¿Quién o qué lo hizo posible?', '¿Cómo podrías expresar tu gratitud?'],
    fr: ['Pour quel moment de la journée ressentez-vous de la gratitude ?', 'Qu’avez-vous apprécié dans ce moment ?', 'De quel détail aimeriez-vous vous souvenir ?', 'Qui ou quoi a rendu cela possible ?', 'Comment pourriez-vous exprimer votre gratitude ?'],
    de: ['Für welchen Moment bist du heute dankbar?', 'Was hast du daran geschätzt?', 'An welches Detail möchtest du dich erinnern?', 'Wer oder was hat diesen Moment ermöglicht?', 'Wie könntest du deine Dankbarkeit ausdrücken?'],
    it: ['Per quale momento di oggi provi gratitudine?', 'Che cosa hai apprezzato di quel momento?', 'Quale dettaglio vorresti ricordare?', 'Chi o che cosa lo ha reso possibile?', 'Come potresti esprimere la tua gratitudine?'],
    pt: ['Por que momento de hoje sente gratidão?', 'O que apreciou nesse momento?', 'De que detalhe gostaria de se lembrar?', 'Quem ou o que tornou isso possível?', 'Como poderia expressar a sua gratidão?'],
  },
  anxiety_log: {
    en: ['What was happening when you noticed the anxiety?', 'What did you worry might happen?', 'What made that outcome seem likely?', 'What points to another possibility?', 'What could help you cope in this situation?'],
    he: ['מה קרה כשהרגשת שהחרדה עולה?', 'מה חששת שיקרה?', 'מה גרם לך לחשוב שזה עלול לקרות?', 'מה מצביע על אפשרות אחרת?', 'מה יכול לעזור לך להתמודד במצב הזה?'],
    es: ['¿Qué ocurría cuando notaste la ansiedad?', '¿Qué temías que ocurriera?', '¿Qué te hizo pensar que era probable?', '¿Qué apunta a otra posibilidad?', '¿Qué te ayudaría a afrontar esta situación?'],
    fr: ['Que se passait-il quand vous avez ressenti de l’anxiété ?', 'Que craigniez-vous ?', 'Qu’est-ce qui rendait cette issue probable à vos yeux ?', 'Qu’est-ce qui suggère une autre possibilité ?', 'Qu’est-ce qui pourrait vous aider à faire face ?'],
    de: ['Was geschah, als du die Angst bemerkt hast?', 'Was hast du befürchtet?', 'Was ließ das wahrscheinlich erscheinen?', 'Was spricht für einen anderen Verlauf?', 'Was könnte dir helfen, damit umzugehen?'],
    it: ['Che cosa stava succedendo quando hai notato l’ansia?', 'Che cosa temevi potesse succedere?', 'Che cosa rendeva probabile questo esito?', 'Che cosa suggerisce un’altra possibilità?', 'Che cosa potrebbe aiutarti ad affrontare questa situazione?'],
    pt: ['O que acontecia quando sentiu ansiedade?', 'O que receava que acontecesse?', 'O que fez esse resultado parecer provável?', 'O que aponta para outra possibilidade?', 'O que poderia ajudar a lidar com esta situação?'],
  },
  mood_journal: {
    en: ['When did you notice a change in your mood?', 'What was on your mind then?', 'What seemed to lift your mood?', 'What seemed to lower your mood?', 'What small step would you like to try next?'],
    he: ['מתי הבחנת בשינוי במצב הרוח שלך?', 'מה עבר לך בראש באותו רגע?', 'מה שיפר את מצב הרוח שלך?', 'מה הכביד עליך?', 'איזה צעד קטן היית רוצה לנסות בהמשך?'],
    es: ['¿Cuándo notaste un cambio en tu estado de ánimo?', '¿Qué pensabas en ese momento?', '¿Qué pareció animarte?', '¿Qué pareció desanimarte?', '¿Qué pequeño paso te gustaría dar ahora?'],
    fr: ['Quand avez-vous remarqué un changement d’humeur ?', 'À quoi pensiez-vous à ce moment-là ?', 'Qu’est-ce qui a semblé vous remonter le moral ?', 'Qu’est-ce qui a semblé vous peser ?', 'Quel petit pas aimeriez-vous essayer ensuite ?'],
    de: ['Wann hast du eine Veränderung deiner Stimmung bemerkt?', 'Was ging dir da durch den Kopf?', 'Was hat deine Stimmung gehoben?', 'Was hat deine Stimmung gedrückt?', 'Welchen kleinen Schritt möchtest du als Nächstes ausprobieren?'],
    it: ['Quando hai notato un cambiamento di umore?', 'A cosa pensavi in quel momento?', 'Che cosa ha migliorato il tuo umore?', 'Che cosa ha peggiorato il tuo umore?', 'Quale piccolo passo vorresti provare ora?'],
    pt: ['Quando notou uma mudança no seu humor?', 'Em que pensava nesse momento?', 'O que parece ter melhorado o seu humor?', 'O que parece ter piorado o seu humor?', 'Que pequeno passo gostaria de experimentar agora?'],
  },
};

export function journalQuestions(entry, language) {
  if (entry?.custom_fields?.prompt_version !== 1 || entry?.template_id || !Object.hasOwn(questions, entry?.entry_type)) return null;
  const [situation, automatic_thoughts, evidence_for, evidence_against, balanced_thought] =
    questions[entry.entry_type][normalizeAppLocale(language, 'en')];
  return { situation, automatic_thoughts, evidence_for, evidence_against, balanced_thought };
}
