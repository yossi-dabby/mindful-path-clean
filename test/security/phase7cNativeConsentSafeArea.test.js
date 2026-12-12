import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(path,'utf8');
const chat = read('src/pages/Chat.jsx');

describe('Phase 7C physical Android findings',()=>{
  it('requires positively resolved consent before all explicit and automatic AI entry points',()=>{
    expect(chat).toContain('const canUseChatAI = isConsentResolved && !showConsentBanner;');
    expect(chat).toMatch(/useEffect\(\(\) => \{\s*if \(!canUseChatAI\) return;\s*const urlParams/);
    expect(chat).toContain('}, [location.search, canUseChatAI]);');
    // Crisis protection is additive: the original consent gate must still
    // execute before any explicit or automatic AI entry point can proceed.
    expect(chat).toMatch(/const startNewConversationWithIntent = async \(intentParam\) => \{\s*if \(riskPanelOpenRef\.current\) return;\s*const sendRiskEpoch = riskEpochRef\.current;\s*if \(!canUseChatAI\) \{\s*revealChatConsent\(\);\s*return;/);
    expect(chat).toMatch(/const handleStartRecording = async \(\) => \{\s*if \(riskPanelOpenRef\.current\) return;\s*const recordingRiskEpoch = riskEpochRef\.current;\s*if \(!canUseChatAI\) return;/);
    expect(chat).toMatch(/const handleTranscribeRecording = async \(\) => \{\s*if \(riskPanelOpenRef\.current\) return;\s*if \(!canUseChatAI\) return;/);
    expect(chat).toMatch(/const handleSendMessage = async \(_opts = \{\}\) => \{\s*if \(riskPanelOpenRef\.current\) return;\s*const sendRiskEpoch = riskEpochRef\.current;\s*if \(!isConsentResolved \|\| showConsentBanner\) \{\s*return;/);
    expect(chat).toMatch(/const handleCheckInComplete = async \(checkinData\) => \{\s*if \(riskPanelOpenRef\.current \|\| !canUseChatAI \|\| !currentConversationId\) return;/);
    expect(chat).toMatch(/const requestSummary = async \(\) => \{\s*if \(riskPanelOpenRef\.current\) return;\s*if \(!canUseChatAI \|\| !currentConversationId\) return;/);
    expect(chat).toMatch(/invoker = 'chat_conversation_switch',\s*\) => \{\s*if \(!canUseChatAI\) return false;/);
  });
  it('places consent before the initial welcome action, not only inside an existing conversation',()=>{
    const empty=chat.slice(chat.indexOf('data-testid="chat-empty-state-scroll"'),chat.indexOf('data-testid="chat-messages" ref='));
    expect(empty).toContain('<InlineConsentBanner onAccept={handleConsentAccept}');
    expect(empty.indexOf('InlineConsentBanner')).toBeLessThan(empty.indexOf('chat-start-first-session'));
    expect(empty).toContain('disabled={showRiskPanel || !canUseChatAI || isConversationInitializing}');
    expect(chat).toContain('data-testid="chat-review-consent"');
    expect(chat).toContain('consentLookupCancelled');
  });
  it('retains real system-bar insets on auth and in the compact keyboard layout',()=>{
    const auth=read('src/components/AuthLayout.jsx');
    for(const edge of ['sat','sab','sal','sar']) expect(auth).toContain('var(--'+edge+', 0px)');
    expect(chat).toContain('#app-scroll-container { padding-top: var(--sat,0px) !important; }');
    expect(chat).toContain('height: calc(100dvh - var(--sat,0px) - var(--mobile-bottom-nav-height, 80px)) !important;');
    expect(read('capacitor.config.ts')).toContain("insetsHandling: 'css'");
  });
  it('retains optional microphone permissions in the newer Android candidate',()=>{
    const manifest=read('android/app/src/main/AndroidManifest.xml');
    expect(manifest).toContain('android.permission.RECORD_AUDIO');
    expect(manifest).toContain('android.permission.MODIFY_AUDIO_SETTINGS');
    expect(manifest).toContain('android:name="android.hardware.microphone" android:required="false"');
    const workflow=read('.github/workflows/android-native-build.yml');
    expect(workflow).toContain('android-build-provenance');
    expect(workflow).toContain('sha256sum android/app/build/outputs/apk/debug/');
  });
});
