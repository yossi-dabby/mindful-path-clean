import { describe, expect, it } from 'vitest';
import { getLegalCopy, LEGAL_CONSENT_VERSION, LEGAL_EFFECTIVE_DATE } from '../../src/components/legal/legalContent.js';
import { providerPrivacyLimits } from '../../src/components/legal/providerPrivacyLimits.js';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';

const phrases = {
  en: {
    live: 'messages from the live database on request',
    separate: 'Files and saved agent memories require separate handling.',
    limit: 'Complete erasure of all provider copies is not confirmed.',
    obsolete: 'nor confirmed a support-assisted conversation-erasure process',
    obsoleteAlt: 'or confirmed a support-assisted conversation-erasure process',
  },
  he: {
    live: 'ואת הודעותיהן ממסד הנתונים הפעיל',
    separate: 'קבצים וזיכרונות סוכן שמורים דורשים טיפול נפרד.',
    limit: 'מחיקה מלאה של כל העותקים אצל הספק טרם אושרה.',
    obsolete: 'לא אישרה הליך למחיקתן באמצעות התמיכה',
  },
  es: {
    live: 'y sus mensajes de la base de datos activa',
    separate: 'Los archivos y las memorias guardadas de los agentes requieren una gestión separada.',
    limit: 'No se ha confirmado la eliminación completa de todas las copias del proveedor.',
    obsolete: 'ni confirmado un procedimiento de soporte para borrar conversaciones',
  },
  fr: {
    live: 'et leurs messages de la base de données active',
    separate: 'Les fichiers et les mémoires enregistrées des agents nécessitent un traitement distinct.',
    limit: 'L’effacement complet de toutes les copies du prestataire n’est pas confirmé.',
    obsolete: 'ni confirmation d’une procédure de suppression des conversations par le support',
  },
  de: {
    live: 'und deren Nachrichten aus der aktiven Datenbank löschen',
    separate: 'Dateien und gespeicherte Agentenerinnerungen erfordern eine gesonderte Bearbeitung.',
    limit: 'Die vollständige Löschung aller Anbieterkopien ist nicht bestätigt.',
    obsolete: 'noch ein bestätigtes Löschverfahren durch den Support bereitgestellt',
  },
  it: {
    live: 'e i relativi messaggi dal database attivo',
    separate: 'I file e le memorie salvate degli agenti richiedono una gestione separata.',
    limit: 'La cancellazione completa di tutte le copie del fornitore non è confermata.',
    obsolete: 'né confermato una procedura di eliminazione delle conversazioni tramite supporto',
  },
  pt: {
    live: 'e as respetivas mensagens da base de dados ativa',
    separate: 'Os ficheiros e as memórias guardadas dos agentes exigem tratamento separado.',
    limit: 'A eliminação completa de todas as cópias do fornecedor não está confirmada.',
    obsolete: 'nem confirmou um procedimento de eliminação de conversas pelo suporte',
  },
};
const esc = value => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

describe('P4: consistent privacy and support-assisted erasure disclosures', () => {
  it.each(INFORMATION_LANGUAGES)('keeps the summary and detailed limits consistent in %s', lang => {
    const copy = getLegalCopy(lang);
    const { live, separate, limit, obsolete, obsoleteAlt } = phrases[lang];
    const [summary, retention] = copy.privacy.sections[5].paragraphs;
    expect(summary).toContain('Base44');
    expect(summary).toContain(live);
    expect(summary).toContain(separate);
    expect(summary).toContain(limit);
    expect(retention).toContain('60');
    expect(retention).toContain('7');
    const section = copy.privacy.sections.find(item => item.id === 'provider-limits');
    expect(section).toEqual({ id: 'provider-limits', ...providerPrivacyLimits[lang] });
    expect(copy.providerLimits).toEqual(providerPrivacyLimits[lang]);
    const allPrivacy = JSON.stringify(copy.privacy);
    expect(allPrivacy).not.toContain(obsolete);
    if (obsoleteAlt) expect(allPrivacy).not.toContain(obsoleteAlt);
    expect(copy.privacy.effectiveDate).toBe('2026-12-11');
  });

  it.each(INFORMATION_LANGUAGES)('renders the same correction on the public privacy page and preserves deletion guidance in %s', lang => {
    const copy = getLegalCopy(lang);
    const privacy = renderPublicInformation('/privacy', lang);
    expect(privacy).toContain(esc(copy.privacy.sections[5].paragraphs[0]));
    expect(privacy).toContain(copy.privacy.effectiveDate);
    expect(privacy).not.toContain(esc(phrases[lang].obsolete));
    if (phrases[lang].obsoleteAlt) expect(privacy).not.toContain(esc(phrases[lang].obsoleteAlt));
    for (const path of ['/privacy', '/account-deletion', '/data-deletion', '/faq']) {
      const html = renderPublicInformation(path, lang);
      for (const paragraph of copy.providerLimits.paragraphs) expect(html).toContain(esc(paragraph));
    }
  });

  it('does not change the terms or chat consent versions for a disclosure-only correction', () => {
    expect(LEGAL_CONSENT_VERSION).toBe('2026-11-09');
    expect(LEGAL_EFFECTIVE_DATE).toBe('2026-11-09');
    for (const lang of INFORMATION_LANGUAGES) expect(getLegalCopy(lang).terms.effectiveDate).toBe('2026-12-01');
  });
});
