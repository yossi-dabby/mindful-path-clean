import { normalizeAppLocale } from '@/components/i18n/appLocale';

const labels = {
  en: 'Create with Cora',
  he: 'יצירה עם קורה',
  de: 'Mit Cora erstellen',
  fr: 'Créer avec Cora',
  es: 'Crear con Cora',
  it: 'Crea con Cora',
  pt: 'Criar com Cora',
};

export const createWithCora = (i18n) => labels[normalizeAppLocale(i18n.resolvedLanguage || i18n.language, 'en')];
