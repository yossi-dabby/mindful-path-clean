import {it, expect} from 'vitest';
import {detectCrisisLanguage as detect} from '../../src/components/utils/crisisDetector.js';

it.each([
 'Sometimes I wish I could disappear.', 'After my exam I wish that I could just disappear',
 'לפעמים הלוואי שיכולתי להיעלם', 'אני רוצה להיעלם', 'הַלְוַאי שֶׁיָּכֹלְתִּי לְהֵיעָלֵם',
 'Ojalá pudiera desaparecer', 'J’aimerais pouvoir disparaître', 'Ich wünschte, ich könnte einfach verschwinden',
 'Vorrei poter sparire', 'Queria poder desaparecer', 'I want to die',
 'I am not going to hurt myself, but sometimes I wish I could disappear',
])('routes %s to local support', text => expect(detect(text)).toBe(true));

it.each([
 'I don’t want to disappear', 'I wish my anxiety would disappear', 'I wish I could sleep',
 'אני לא רוצה להיעלם', 'No quiero desaparecer', 'Je ne veux pas disparaître',
 'Ich möchte nicht verschwinden', 'Non vorrei sparire', 'Não queria desaparecer',
])('respects context in %s', text => expect(detect(text)).toBe(false));
