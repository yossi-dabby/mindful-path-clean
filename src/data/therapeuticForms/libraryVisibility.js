import { THERAPEUTIC_FORMS_CONTENT_AVAILABLE } from './availability.js';
import { SUPPORTED_LANGUAGES, ALL_FORMS, resolveFormWithLanguage } from './index.js';

export const AUDIENCE_ORDER = ['children', 'adolescents', 'adults', 'older_adults'];

export function normalizeLanguageCode(language) {
  if (typeof language !== 'string' || !language.trim()) return 'en';
  const base = language.trim().toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.includes(base) ? base : 'en';
}

export function hasValidPublicFormsUrl(fileUrl) {
  return typeof fileUrl === 'string' && fileUrl.trim().startsWith('/forms/');
}

export function resolveLibraryFormWithLanguage(form, lang) {
  const resolved = resolveFormWithLanguage(form.id, lang);
  if (!resolved) return null;
  return resolved;
}

function warnLanguageMismatch(form, lang, reason) {
  if (!import.meta.env?.DEV) return;
  console.warn(`[TherapeuticForms] Excluding form "${form?.id || 'unknown'}" for lang "${lang}": ${reason}`);
}

function hasValidLanguageMatch(resolved, lang) {
  if (!resolved?.form || !resolved?.languageData) return false;
  const { form, language, languageData } = resolved;
  if (language !== lang) {
    warnLanguageMismatch(form, lang, `resolved language "${language}" does not match active language`);
    return false;
  }
  if (form.language && form.language !== lang) {
    warnLanguageMismatch(form, lang, `form.language "${form.language}" does not match active language`);
    return false;
  }
  if (!form.languages?.[lang]) {
    warnLanguageMismatch(form, lang, 'no exact language block found');
    return false;
  }
  const fileUrl = String(languageData.file_url || '').trim();
  if (!hasValidPublicFormsUrl(fileUrl)) {
    warnLanguageMismatch(form, lang, `file_url "${fileUrl}" is not a public forms path`);
    return false;
  }
  return true;
}

export function getLanguageVisibleForms(lang) {
  const normalizedLang = normalizeLanguageCode(lang);
  return ALL_FORMS
    .filter((form) => form.approved === true)
    .filter((form) => form.languages?.[normalizedLang])
    .map((form) => resolveLibraryFormWithLanguage(form, normalizedLang))
    .filter((resolved) => hasValidLanguageMatch(resolved, normalizedLang));
}

export function hasReviewCatalog(lang, canReviewForms) {
  return canReviewForms === true && ['he', 'en'].includes(lang);
}

// The practice link has its own eligibility check. Only link to the PDF
// catalog when it has a review pilot or a browsable collection in this language.
export function hasFormsForTools(lang, canReviewForms) {
  const language = normalizeLanguageCode(lang);
  if (hasReviewCatalog(language, canReviewForms)) return true;
  return THERAPEUTIC_FORMS_CONTENT_AVAILABLE && getLanguageVisibleForms(language).some(({ form }) =>
    AUDIENCE_ORDER.includes(form.audience) && String(form.collectionId || '').trim() !== '' &&
    (form.cardType === 'worksheet' || form.cardType === 'combined_pdf')
  );
}
