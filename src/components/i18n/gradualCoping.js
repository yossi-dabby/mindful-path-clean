import { normalizeAppLocale } from './appLocale.js';
import { cbtGuideNames } from './cbtGuideNames.js';

// Presentation only. Keep these strings out of exercise records and model context.
const plannerCopy = {
  en: {
    title: 'Personalized Gradual Coping Planner',
    description: `${cbtGuideNames.en} can illustrate fictional scenarios and suggest practical steps tailored to what you share, including gradual practice in everyday situations. You decide whether to try any suggestion. This tool is not intended for diagnosis and does not replace professional assessment or care.`,
  },
  he: {
    title: 'תכנון אישי של התמודדות הדרגתית',
    description: `${cbtGuideNames.he} יכול להדגים תרחישים בדויים וגם להציע צעדים מעשיים המותאמים למה ששיתפתם, לרבות תרגול הדרגתי במצבים בחיי היום־יום. ההחלטה אם לפעול על פי הצעה היא שלכם. הכלי אינו מיועד לאבחון ואינו מחליף הערכה או טיפול מקצועי.`,
  },
  es: {
    title: 'Plan personal de afrontamiento gradual',
    description: `La ${cbtGuideNames.es} puede mostrar situaciones ficticias y sugerirte pasos prácticos basados en lo que compartes, incluida la práctica gradual en situaciones cotidianas. Tú decides si sigues las sugerencias. Esta herramienta no sirve para diagnosticar ni sustituye la evaluación o la atención profesional.`,
  },
  fr: {
    title: 'Plan personnalisé pour faire face aux difficultés par étapes',
    description: `Le ${cbtGuideNames.fr} peut illustrer des situations fictives et proposer des étapes concrètes adaptées à ce que vous partagez, y compris des exercices progressifs au quotidien. Vous décidez de suivre ou non ces suggestions. Cet outil ne sert pas à établir un diagnostic et ne remplace ni une évaluation ni un accompagnement professionnel.`,
  },
  de: {
    title: 'Persönlicher Plan zur schrittweisen Bewältigung',
    description: `Der ${cbtGuideNames.de} kann erfundene Situationen veranschaulichen und anhand Ihrer Angaben praktische Schritte vorschlagen, etwa um schrittweise in Alltagssituationen zu üben. Sie entscheiden, ob Sie einen Vorschlag umsetzen. Dieses Tool dient nicht der Diagnose und ersetzt weder eine fachliche Beurteilung noch eine professionelle Behandlung.`,
  },
  it: {
    title: 'Piano personale per affrontare le difficoltà per gradi',
    description: `La ${cbtGuideNames.it} può illustrare situazioni immaginarie e suggerirti passi concreti in base a ciò che condividi, anche per esercitarti gradualmente nella vita quotidiana. Decidi tu se seguire i suggerimenti. Questo strumento non serve a formulare diagnosi e non sostituisce la valutazione o le cure di un professionista.`,
  },
  pt: {
    title: 'Plano pessoal para enfrentar dificuldades por etapas',
    description: `O ${cbtGuideNames.pt} pode ilustrar situações fictícias e sugerir passos práticos com base no que partilha, incluindo exercícios graduais em situações do dia a dia. Cabe a si decidir se segue as sugestões. Esta ferramenta não se destina a fazer diagnósticos e não substitui a avaliação ou o acompanhamento profissional.`,
  },
};

export function getCopingPlannerCopy(language) {
  return plannerCopy[normalizeAppLocale(language, 'en')];
}
