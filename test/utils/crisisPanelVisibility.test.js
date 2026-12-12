import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const readSource = relativePath => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
const chat = readSource('src/pages/Chat.jsx');
const coach = readSource('src/components/coaching/CoachingChat.jsx');
const wizard = readSource('src/components/coaching/CoachingSessionWizard.jsx');
const dialog = readSource('src/components/chat/CrisisSupportDialog.jsx');
const panel = readSource('src/components/chat/InlineRiskPanel.jsx');
const css = readSource('src/styles/crisis-support.css');

describe('crisis hard-stop visibility and composer state', () => {
  it('clears the blocked draft and both queues in each Chat hard-stop layer', () => {
    const layer1 = chat.slice(chat.indexOf('// Layer 1: Regex-based crisis detection'), chat.indexOf('// Reserve the V2 turn before any asynchronous work.'));
    const layer2 = chat.slice(chat.indexOf('const suppressEnhancedHardStop'), chat.indexOf('const messageText = rawInputText'));
    expect(layer1).toContain("setInputMessage('')");
    expect(layer2).toContain('clearSubmittedDraftIfUnchanged(currentDraft, rawInputText)');
    for (const source of [layer1, layer2]) {
      expect(source).toContain('setShowRiskPanel(true)');
      expect(source).toContain('legacyRapidQueueRef.current = []');
      expect(source).toContain('chatCoordinatorV2Ref.current.reset()');
      expect(source).toContain('setIsLoading(false)');
    }
  });

  it('uses a shared portal and initial keyboard focus, independent of either chat scrollport', () => {
    for (const source of [chat, coach]) {
      expect(source.match(/<CrisisSupportDialog returnFocusTo=/g)).toHaveLength(1);
      expect(source).toContain('{showRiskPanel && <CrisisComposerNotice />}');
      expect(source).not.toContain('<InlineRiskPanel');
      expect(source).toContain('riskPanelOpenRef.current || riskEpochRef.current !== sendRiskEpoch');
    }
    expect(dialog).toContain('<PremiumDialog');
    expect(readSource('src/components/ui/PremiumDialog.jsx')).toContain('<DialogPrimitive.Portal>');
    expect(dialog).toContain('topRef.current?.focus({ preventScroll: true })');
    expect(dialog).toContain('role="alert"');
    expect(dialog).toContain('window.visualViewport');
    expect(css).toContain('overflow-y: auto');
    expect(css).toContain('var(--sat, 0px) - var(--sab, 0px)');
  });

  it('pauses composer actions and message autoscroll while the modal is open', () => {
    expect(chat).toContain('if (showRiskPanel) return;');
    expect(chat).toContain('[messages, isLoading, showRiskPanel, canUseChatAI]');
    expect(chat).toContain('!showRiskPanel && messages.filter');
    expect(chat).toContain('disabled={showRiskPanel || (!inputMessage.trim()');
    expect(coach).toContain('!showRiskPanel && container && followLatestRef.current');
    expect(coach).toContain('!showRiskPanel && quickPrompts[currentSession.stage]');
    expect(coach).toContain('disabled={showRiskPanel || !inputMessage.trim()');
  });

  it('invalidates pending checks at a hard stop and fences stale sends even after dismissal', () => {
    expect(chat.match(/crisisDetectionLifecycleRef\.current\.invalidate\(\)/g)).toHaveLength(3);
    expect(chat).toContain('Ignoring stale Layer 2 result');
    for (const source of [chat, coach]) {
      expect(source).toContain('riskEpochRef.current += 1');
      expect(source).toContain('if (riskPanelOpenRef.current) return;');
    }
  });

  it('also checks the Coach wizard before its automatic opener can write or send', () => {
    const submit = wizard.slice(wizard.indexOf('const handleSubmit'), wizard.indexOf('if (showRiskPanel) return <CrisisSupportDialog'));
    expect(submit.indexOf('.some(detectCrisisWithReason)')).toBeGreaterThan(-1);
    expect(submit.indexOf('.some(detectCrisisWithReason)')).toBeLessThan(submit.indexOf('createSessionMutation.mutate'));
  });

  it('accurately distinguishes chat assistant delivery from safety detection', () => {
    expect(panel).toContain("blockedNotice: 'ההודעה לא נשלחה לסוכן השיחה. משאבי חירום מוצגים להלן.'");
    expect(dialog).toContain('data-testid="risk-message-blocked-notice"');
    expect(dialog).toContain('data-testid="crisis-composer-notice"');
    expect(dialog).toContain('copy.genericGuidance');
  });
});
