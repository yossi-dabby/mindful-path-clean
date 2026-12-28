import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { translations } from '../../src/components/i18n/translations.jsx';
import { applyChatUiTranslations } from '../../src/components/i18n/chatUiTranslations.js';
import { cbtGuideNames } from '../../src/components/i18n/cbtGuideNames.js';
import { getLegalCopy } from '../../src/components/legal/legalContent.js';
import { filmCopy } from '../../server/introduction/film-copy.mjs';

const retired = /companion|מלווה|compañero|acompañante|compagnon|begleiter|compagno|accompagnatore|companheiro|acompanhante/iu;
const read = path => readFileSync(path, 'utf8');
const messages = applyChatUiTranslations(structuredClone(translations));

describe('AI guide and archived conversations', () => {
  it.each(['en', 'he', 'es', 'fr', 'de', 'it', 'pt'])('distinguishes the active guide from history in %s', language => {
    const base = translations[language].translation;
    const { chat, age_gate, crisis_alerts } = messages[language].translation;
    const { consent } = getLegalCopy(language);
    expect(chat.therapist_title).toEqual(cbtGuideNames[language]);
    expect(base.chat.welcome).toEqual(chat.welcome);
    expect(base.age_gate.message).toBe(age_gate.message);
    expect(age_gate.message).toContain('18');
    expect(consent.acknowledgement).toContain('18');
    expect(crisis_alerts.ai_companion).not.toBe(chat.therapist_title);
    for (const copy of [chat.welcome.message, age_gate.message, consent.wellnessBody]) {
      expect(copy).toMatch(/CBT|TCC/u);
      expect(copy).toMatch(/\b(?:AI|IA|KI)\b|בינה ה?מלאכותית/u);
      expect(copy).not.toMatch(retired);
    }
    expect(crisis_alerts.ai_companion).not.toMatch(retired);
    expect(filmCopy[language].films[2][1]).not.toMatch(retired);
  });

  it('keeps the archived agent unavailable and out of the app shell', () => {
    const archived = JSON.parse(read('base44/agents/ai_companion.jsonc'));
    expect(archived.instructions).toContain('ARCHIVED AGENT');
    expect(archived.allow_anonymous_access).toBe(false);
    expect(archived.tool_configs).toEqual([]);
    expect(archived.memory_config.enabled).toBe(false);
    for (const path of ['src/Layout.jsx', 'src/App.jsx', 'src/pages/Chat.jsx']) {
      expect(read(path)).not.toMatch(/<\s*(?:Draggable)?AiCompanion\b|from ['"][^'"]*AiCompanion/);
    }
  });

  it('keeps installation copy and translated film captions consistent', () => {
    expect(JSON.parse(read('public/manifest.json')).description).not.toMatch(retired);
    expect(read('server/public-media/film/info-03-he-v3.vtt')).not.toMatch(retired);
  });
});
