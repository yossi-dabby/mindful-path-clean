import { normalizeAppLocale } from './appLocale.js';
import { cbtGuideNames } from './cbtGuideNames.js';

// Presentation only. Keep these strings out of exercise records and model context.
const plannerCopy = {
  en: {
    title: 'Personalized Gradual Coping Planner',
    description: `${cbtGuideNames.en} helps you explore CBT principles through educational simulations, personal reflection and suggestions for gradual practice in everyday life. Suggestions are based on what you choose to share. You decide whether to try them. This tool is not intended for diagnosis and does not replace professional assessment or care.`,
  },
  he: {
    title: 'תכנון אישי של התמודדות הדרגתית',
    description: `${cbtGuideNames.he} מאפשר להכיר עקרונות CBT באמצעות סימולציות לימודיות, התבוננות אישית והצעות לתרגול הדרגתי בחיי היום־יום. ההצעות מבוססות על המידע שבחרתם לשתף. ההחלטה אם ליישמן היא שלכם. הכלי אינו מיועד לאבחון ואינו מחליף הערכה או טיפול מקצועי.`,
  },
  es: {
    title: 'Plan personal de afrontamiento gradual',
    description: `La ${cbtGuideNames.es} te ayuda a conocer los principios de la TCC mediante simulaciones educativas, reflexión personal y propuestas para practicar de forma gradual en la vida diaria. Las sugerencias se basan en lo que decides compartir. Tú eliges si las pones en práctica. Esta herramienta no sirve para diagnosticar ni sustituye la evaluación o la atención profesional.`,
  },
  fr: {
    title: 'Plan personnalisé pour faire face aux difficultés par étapes',
    description: `Le ${cbtGuideNames.fr} vous aide à découvrir les principes des TCC à travers des simulations pédagogiques, une réflexion personnelle et des suggestions pour vous exercer progressivement au quotidien. Ces suggestions se fondent sur ce que vous choisissez de partager. Vous décidez de les suivre ou non. Cet outil ne sert pas à établir un diagnostic et ne remplace ni une évaluation ni des soins professionnels.`,
  },
  de: {
    title: 'Persönlicher Plan zur schrittweisen Bewältigung',
    description: `Der ${cbtGuideNames.de} vermittelt CBT-Grundlagen anhand von Lernsimulationen, persönlicher Reflexion und Vorschlägen zum schrittweisen Üben im Alltag. Die Vorschläge beruhen auf den Angaben, die Sie freiwillig teilen. Sie entscheiden, ob Sie sie umsetzen. Dieses Tool dient nicht der Diagnose und ersetzt weder eine fachliche Beurteilung noch eine professionelle Behandlung.`,
  },
  it: {
    title: 'Piano personale per affrontare le difficoltà per gradi',
    description: `La ${cbtGuideNames.it} ti aiuta a conoscere i principi della CBT attraverso simulazioni didattiche, riflessioni personali e proposte per esercitarti gradualmente nella vita quotidiana. I suggerimenti si basano su ciò che scegli di condividere. Decidi tu se seguirli. Questo strumento non serve a formulare diagnosi e non sostituisce la valutazione o le cure di un professionista.`,
  },
  pt: {
    title: 'Plano pessoal para enfrentar dificuldades por etapas',
    description: `O ${cbtGuideNames.pt} ajuda a conhecer os princípios da TCC através de simulações educativas, reflexão pessoal e sugestões de prática gradual no dia a dia. As sugestões baseiam-se no que decide partilhar. Cabe a si decidir se as põe em prática. Esta ferramenta não se destina a fazer diagnósticos e não substitui a avaliação ou os cuidados de um profissional.`,
  },
};

export function getCopingPlannerCopy(language) {
  return plannerCopy[normalizeAppLocale(language, 'en')];
}
