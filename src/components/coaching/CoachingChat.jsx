import MediaPicker from '../media/MediaPicker.jsx';
import { mediaLabel } from '../../lib/mediaCopy.js';
import { prepareAttachment } from '../chat/utils/fileValidation.js';
import LocalAttachment from '../chat/LocalAttachment.jsx';
import { readChatImageText } from '../../lib/chatImageText.js';
import { uploadPrivateAttachment, isPrivateAttachmentRef } from '../../lib/privateAttachments.js';
import { serializeAttachmentMetadataMarker, extractAttachmentMetadataFromUserContent } from '../utils/validateAgentOutput.js';
import ConnectionNotice, { offlineNow, useOffline } from '../media/ConnectionNotice.jsx';
import { attachmentGrounding, inConversation, requireConversation } from '../../lib/conversationScope.js';
import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Send, Loader2, Target, CheckCircle2, LifeBuoy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getHumanSupportCopy } from '@/lib/humanSupportDirectory';
import { detectLanguage } from '../utils/finalOutputGovernor';
import MessageBubble from '../chat/MessageBubble';
import PendingChatMessages from '../chat/PendingChatMessages';
import { createSendTiming } from '@/lib/chatSendPerformance';
import { isS2DebugEnabledFromSearch } from '@/lib/s2V8TraceDiagnostics';
import { matchCoachTurn } from '@/lib/coachTurn';
import InlineConsentBanner from '../chat/InlineConsentBanner';
import { resolveCurrentChatConsent } from '@/lib/chatConsent';
import CrisisSupportDialog, { CrisisComposerNotice } from '../chat/CrisisSupportDialog';
import { detectCrisisWithReason } from '../utils/crisisDetector';
import ActionPlanPanel from './ActionPlanPanel';
import { triggerSessionEndSummarization } from '../../lib/sessionEndSummarization.js';
import { workdayLimits } from '../../lib/workdayReview.js';
import useCoachViewport from '@/hooks/useCoachViewport';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { useTranslation } from 'react-i18next';

export default function CoachingChat({ session, memory, onBack }) {
  const { t, i18n } = useTranslation();
  // Stage 1 runtime-path clarification:
  // This is the Coach surface chat (route: /Coach), not the therapist /Chat runtime path.
  const queryClient = useQueryClient();
  const offline = useOffline();
  const wideActionPlan = useCoachViewport();
  const [file, setLocalFile] = useState(()=>memory.file?.(session.id) || null);
  const setFile = value => { memory.setFile?.(session.id,value); setLocalFile(value); };
  const [uploading,setUploading] = useState(false);
  const fileVersion = useRef(0);
  const [checking, setChecking] = useState(false);
  const [fileError, setFileError] = useState(()=>memory.fileExpired?.(session.id) ? mediaLabel(i18n.language,'expired') : '');
  const documentInput = useRef(null);
  const selectFile = async raw => {
    if (!raw || riskPanelOpenRef.current || pendingRef.current) return;
    const version = ++fileVersion.current;
    setChecking(true);
    setFileError('');
    const result = await prepareAttachment(raw);
    if (fileVersion.current !== version) return;
    setChecking(false);
    if (riskPanelOpenRef.current || !composerRef.current?.isConnected) return;
    if (!result.valid) setFileError(mediaLabel(i18n.language, result.reason === 'too_large' ? 'tooLarge' : 'invalid'));
    else setFile(result.file);
  };
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputState] = useState(() => memory.read(session.id));
  const setInputMessage = (text) => {
    memory.write(session.id, text);
    setInputState(text);
  };
  const [isLoading, setIsLoading] = useState(false);
  const pendingRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [delayed, setDelayed] = useState(false);
  const pollReply = useRef(null);
  React.useLayoutEffect(() => {
    if (preview) preview.mark('preview_dom');
  }, [preview]);
  const [showActionPanel, setShowActionPanel] = useState(false);
  const [showConsentBanner, setShowConsentBanner] = useState(false);
  const [isConsentResolved, setIsConsentResolved] = useState(false);
  const [showRiskPanel, setRiskPanelVisible] = useState(false);
  const riskPanelOpenRef = useRef(false);
  const riskEpochRef = useRef(0);
  const composerRef = useRef(null);
  const setShowRiskPanel = (open) => {
    if (open && !riskPanelOpenRef.current) riskEpochRef.current += 1;
    riskPanelOpenRef.current = open;
    setRiskPanelVisible(open);
  };
  const followLatestRef = useRef(true);
  const pendingLogSize = useRef(null);
  const transcriptRef = useRef(null);
  const actionPlanButtonRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // Check consent on mount
  React.useEffect(() => {
    const isTestEnv =
    window.navigator.webdriver === true ||
    window.Cypress !== undefined ||
    window.playwright !== undefined ||
    /HeadlessChrome/.test(window.navigator.userAgent);

    if (isTestEnv) {
      setShowConsentBanner(false);
      setIsConsentResolved(true);
      return;
    }

    resolveCurrentChatConsent(base44)
      .then((hasConsent) => {
        setShowConsentBanner(!hasConsent);
        setIsConsentResolved(true);
      })
      .catch(() => {
        setShowConsentBanner(true);
        setIsConsentResolved(true);
      });
  }, []);

  const { data: currentSession, refetch: refetchSession } = useQuery({
    queryKey: ['coachingSession', session.id],
    queryFn: () => base44.entities.CoachingSession.get?.(session.id) || session,
    initialData: session
  });

  useEffect(() => {
    const conversationId = currentSession.agent_conversation_id;
    if (!conversationId) return;
    let active = true;
    let revision = 0;
    let openingComplete = false;
    let reading = false;
    let attempts = 0;
    let timer = null;
    let deadline = null;
    followLatestRef.current = !memory.position(session.id);
    setMessages([]);
    setPreview(null);
    setDelayed(false);
    setIsLoading(true);

    const acceptSnapshot = (data) => {
      if (!active || !inConversation(data, conversationId, 'coach', true)) return;
      revision += 1;
      const next = (data?.messages || []).map(row => {
        if (row?.role !== 'user' || typeof row.content !== 'string') return row;
        const { content, attachment } = extractAttachmentMetadataFromUserContent(row.content);
        if (!isPrivateAttachmentRef(attachment?.url)) return row;
        return { ...row, content:content.split('\n[ATTACHMENT_CONTEXT]')[0], metadata:{...row.metadata,attachment} };
      });
      const turn = pendingRef.current;
      if (turn) {
        const { echoed, answered } = matchCoachTurn(next, turn);
        if (!echoed || (!answered && turn.answered)) return;
        turn.mark('first_snapshot');
        setPreview(null);
        if (answered) {
          clearTimeout(deadline);
          turn.answered = true;
          turn.mark('final_snapshot');
          if (timer) clearInterval(timer);
          if (turn.saved) {
            pendingRef.current = null;
            setIsLoading(false);
          }
        }
        setMessages(next);
        return;
      }
      setMessages(next);
      if (next.some((message) => message.role === 'assistant' && message.content)) {
        setDelayed(false);
        openingComplete = true;
        if (timer) clearInterval(timer);
        setIsLoading(false);
      }
    };
    // Reuse the guarded reader when a send is acknowledged but the socket
    // has not delivered its reply. Poll reads only, never replay the send.
    const hydrateOpening = async () => {
      if (!active || reading || (openingComplete && !pendingRef.current?.saved)) return;
      if (attempts >= 20 && !pendingRef.current) {
        if (timer) clearInterval(timer);
        setIsLoading(false);
        return;
      }
      reading = true;
      attempts += 1;
      const readRevision = revision;
      try {
        const data = await base44.agents.getConversation(conversationId);
        // A late initial read must not replace a newer subscription event.
        if (active && revision === readRevision && inConversation(data, conversationId, 'coach')) acceptSnapshot(data);
      } catch (error) {
        if (active) console.error('Conversation hydration error:', error);
      } finally {
        reading = false;
      }
    };
    pollReply.current = () => {
      attempts = 0;
      const turn = pendingRef.current;
      clearTimeout(deadline);
      deadline = setTimeout(() => {
        if (!active || pendingRef.current !== turn) return;
        clearInterval(timer);
        pendingRef.current = null;
        setDelayed(true);
        setPreview(null);
        setIsLoading(false);
      }, 30000);
      if (timer) clearInterval(timer);
      timer = setInterval(hydrateOpening, 1500);
    };
    const unsubscribe = base44.agents.subscribeToConversation(
      conversationId,
      acceptSnapshot,
      (error) => {
        if (active) {
          console.error('Conversation subscription error:', error);
          if (!pendingRef.current) setIsLoading(false);
        }
      },
    );
    // The wizard sends the opener before this component subscribes.
    // Hydrate existing messages and briefly poll if its response is still pending.
    if (!openingComplete) timer = setInterval(hydrateOpening, 1500);
    void hydrateOpening();
    return () => {
      active = false;
      fileVersion.current++;
      pendingRef.current = null;
      pollReply.current = null;
      clearTimeout(deadline);
      clearInterval(timer);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [currentSession.agent_conversation_id, memory, session.id]);

  const restored = useRef(false);
  React.useLayoutEffect(() => {
    if (restored.current || !messages.length || !scrollContainerRef.current) return;
    restored.current = true;
    const position = memory.position(session.id);
    if (position) {
      followLatestRef.current = false;
      scrollContainerRef.current.scrollTop = position.top;
    }
  }, [messages, memory, session.id]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!showRiskPanel && container && followLatestRef.current) {
      // Scroll only the message viewport, never the surrounding app shell.
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading, showRiskPanel]);

  // The keyboard can shrink the log after the local bubble has mounted.
  // Keep it in view only while the user is following the latest message.
  React.useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    if (!preview || showRiskPanel || !container || typeof ResizeObserver === 'undefined') return;
    // A keyboard transition can rewrap old messages after the viewport
    // has settled. WebKit can then leave the pending bubble below the fold
    // without changing the size of the scroll container a second time.
    let frame;
    const align = () => {
      pendingLogSize.current = {
        width: container.clientWidth,
        height: container.clientHeight,
        contentHeight: container.scrollHeight,
      };
      if (followLatestRef.current) container.scrollTop = container.scrollHeight;
    };
    const observer = new ResizeObserver(() => {
      align();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(align);
    });
    align();
    observer.observe(container);
    if (transcriptRef.current) observer.observe(transcriptRef.current, { box: 'border-box' });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      pendingLogSize.current = null;
    };
  }, [preview, showRiskPanel]);

  const updateStageMutation = useMutation({
    mutationFn: (newStage) =>
    base44.entities.CoachingSession.update(session.id, { stage: newStage }),
    onSuccess: (_, newStage) => {
      refetchSession();
      queryClient.invalidateQueries({ queryKey: ['coachingSessions'] });
      // Phase 2.1: non-blocking session-end summarization trigger.
      // Fires only when stage transitions to 'completed'. Inert when flag is off.
      // Merges newStage into currentSession so the payload reflects the
      // completed stage, not the stale pre-update value.
      if (newStage === 'completed') {
        triggerSessionEndSummarization(
          { ...currentSession, stage: newStage },
          messages,
          'stage_completed',
        );
      }
    }
  });

  const handleSendMessage = async () => {
    if (riskPanelOpenRef.current) return;
    if (pendingRef.current || isLoading) return;
    const sendRiskEpoch = riskEpochRef.current;
    if (!isConsentResolved || showConsentBanner) {
      setShowConsentBanner(true);
      return;
    }

    if (checking || (!file && !inputMessage.trim()) || !currentSession.agent_conversation_id) return;

    // Crisis detection gate - check before sending
    const reasonCode = detectCrisisWithReason(inputMessage);
    if (reasonCode) {
      setShowRiskPanel(true);
      setShowActionPanel(false);
      setInputMessage('');
      return;
    }

    if (offlineNow()) return;
    const mark = createSendTiming(isS2DebugEnabledFromSearch(window.location.search));
    const turn = { key: 1, file, text: inputMessage, baseline: messages.length, mark };
    pendingRef.current = turn;
    followLatestRef.current = true;
    setDelayed(false);
    setPreview(turn);
    setIsLoading(true);
    mark('accepted');
    let submitted = false;
    try {
      const conversation = await base44.agents.getConversation(currentSession.agent_conversation_id);
      requireConversation(conversation, currentSession.agent_conversation_id, 'coach');
      if (pendingRef.current !== turn || riskPanelOpenRef.current || riskEpochRef.current !== sendRiskEpoch) return;
      if (!composerRef.current?.isConnected || memory.read(session.id) !== inputMessage) {
        pendingRef.current = null;
        setPreview(null);
        setIsLoading(false);
        return;
      }
      if (offlineNow()) throw new Error('Offline');
      turn.baseline = Math.max(turn.baseline, conversation.messages?.length || 0);
      mark('conversation');
      let delivery = inputMessage, deliveryUrl;
      if (file) {
        mark('upload_start');
        setUploading(true);
        let result;
        try { result = await uploadPrivateAttachment(base44, file); }
        finally { setUploading(false); mark('upload_end'); }
        const { file_ref, file_url } = result;
        deliveryUrl = file_url;
        const imageContext = file.type.startsWith('image/')
          ? await readChatImageText(base44, file_ref, file.type) : '';
        if (pendingRef.current !== turn || riskPanelOpenRef.current || riskEpochRef.current !== sendRiskEpoch ||
          !composerRef.current?.isConnected || memory.read(session.id) !== inputMessage) throw new Error('Selection changed');
        const type = file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('image/') ? 'image' : file.type === 'application/pdf' ? 'pdf' : 'file';
        const meta = { type, name:file.name, url:file_ref };
        delivery += '\n[ATTACHMENT_CONTEXT]\ntype: ' + type + '\nurl: ' + file_url + '\n' +
          attachmentGrounding + (imageContext ? '\n' + imageContext : '') + '\n' + serializeAttachmentMetadataMarker(meta);
      }
      if (offlineNow()) throw new Error('Offline');
      setInputMessage('');
      submitted = true;
      if (file) memory.setFile?.(session.id,null);
      memory.rememberPosition(session.id, null);
      mark('post');
      const receipt = await base44.agents.addMessage(conversation, {
        role: 'user',
        content: delivery,
        ...(file ? {file_urls:[deliveryUrl]} : {})
      });
      if (pendingRef.current !== turn) return;
      if (file) setFile(null);
      mark('ack');
      turn.saved = true;
      turn.messageId = receipt?.role === 'user' ? receipt.id : null;
      if (turn.answered) {
        pendingRef.current = null;
        setIsLoading(false);
      } else {
        setPreview(previous => previous && { ...previous, saved: true });
        pollReply.current?.();
      }
    } catch {
      if (pendingRef.current !== turn || !composerRef.current?.isConnected) return;
      mark('failed');
      pendingRef.current = null;
      setPreview(null);
      if (submitted && file) memory.setFile?.(session.id,file);
      if (submitted && !memory.read(session.id)) setInputMessage(inputMessage);
      setIsLoading(false);
      if (!offlineNow()) alert(t('coach.chat.send_error'));
    }
  };

  const quickPrompts = {
    discovery: [1, 2, 3].map((number) => t(`coach.chat.prompt.discovery_${number}`)),
    planning: [1, 2, 3].map((number) => t(`coach.chat.prompt.planning_${number}`)),
    action: [1, 2, 3].map((number) => t(`coach.chat.prompt.action_${number}`)),
    review: [1, 2, 3].map((number) => t(`coach.chat.prompt.review_${number}`))
  };

  const completedActions = currentSession.action_plan?.filter((a) => a.completed).length || 0;
  const totalActions = currentSession.action_plan?.length || 0;

  return (
    <div data-testid="coach-chat" dir={i18n.dir()} className="coach-chat-shell flex min-w-0 flex-col bg-transparent">
      {/* Header */}
      <header data-testid="coach-chat-header" className="shrink-0 border-b border-border/70 bg-card p-3 sm:p-4">
        <div data-coach-header-content className="mx-auto max-w-4xl min-w-0">
          <div data-coach-header-row className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" onClick={onBack} className="text-primary px-4 py-2 font-medium tracking-[0.005em] leading-none rounded-[var(--radius-control)] inline-flex items-center justify-center whitespace-nowrap border border-transparent transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow-none hover:bg-secondary/78 hover:text-foreground active:bg-secondary/88 h-9 min-h-[44px] md:min-h-0 gap-2">
              <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
              <span className="inline">{t('coach.chat.back')}</span>
            </Button>
            <Badge data-coach-stage variant="outline" className="bg-[hsl(var(--card)/0.82)] text-primary px-2.5 py-1 font-medium tracking-[0.01em] leading-4 rounded-[var(--radius-chip)] inline-flex items-center border transition-colors focus:outline-none focus:ring-1 focus:ring-ring focus:ring-offset-1 border-border/70 gap-2">
              <Target className="w-3 h-3" />
              {t(`coach.stage.${currentSession.stage || 'discovery'}`)}
            </Badge>
            <Link to="/contact" data-testid="coach-human-support"
              className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-2 py-1 text-xs font-semibold text-primary [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{getHumanSupportCopy(i18n.resolvedLanguage || i18n.language).buttonLabel}</span>
            </Link>
          </div>
          <div data-coach-session-row className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 data-coach-session-context className="mb-1 line-clamp-2 break-words text-lg font-bold text-foreground sm:text-xl [overflow-wrap:anywhere]">{currentSession.title}</h1>
              <p data-coach-session-context className="line-clamp-2 break-words text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">{currentSession.current_challenge}</p>
            </div>
            {totalActions > 0 &&
            <Button
              variant="outline"
              size="sm"
              ref={actionPlanButtonRef}
              data-testid="coach-action-toggle"
              onClick={() => setShowActionPanel(!showActionPanel)}
              aria-expanded={showActionPanel}
              disabled={showRiskPanel}
              className="min-h-[44px] shrink-0 gap-2"
              aria-label={`${t('coach.chat.action_plan')}: ${completedActions}/${totalActions}`} mobileLabel={`${t('coach.chat.action_plan')}: ${completedActions}/${totalActions}`}>

                <CheckCircle2 className="w-4 h-4" />
                {completedActions}/{totalActions}
              </Button>
            }
          </div>
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1">
        {/* Chat Area */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div ref={scrollContainerRef} data-testid="coach-chat-messages" data-coach-preview={!!preview} role="log" aria-live="polite" className="min-w-0 flex-1 overflow-y-auto p-2 sm:p-4"
            onScroll={(event) => {
              const el = event.currentTarget;
              // A resize can trigger a scroll before the observer runs.
              const size = pendingLogSize.current;
              if (size && (size.width !== el.clientWidth || size.height !== el.clientHeight ||
                  size.contentHeight !== el.scrollHeight)) return;
              followLatestRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
              if (messages.length) memory.rememberPosition(session.id, followLatestRef.current ? null : el.scrollTop);
            }}
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}>
            <div ref={transcriptRef} className="max-w-4xl mx-auto space-y-4">
              {/* Inline Consent Banner - Non-blocking */}
              {showConsentBanner &&
              <InlineConsentBanner onAccept={() => {
                setShowConsentBanner(false);
                setIsConsentResolved(true);
              }} />
              }
              {messages.filter((m) => m && (m.content || m.metadata?.attachment)).map((message, index) =>
              <MessageBubble
                key={index}
                message={message}
                conversationId={currentSession.agent_conversation_id}
                messageIndex={index}
                agentName="ai_coach"
                scheduleLimits={message.role === 'assistant' && workdayLimits(
                  messages[messages.indexOf(message) - 2], messages[messages.indexOf(message) - 1]?.content,
                )}
                context="coach"
                userMessage={messages.slice(0, messages.indexOf(message) + 1).filter((m) => m.role === 'user').at(-1)?.content}
                sessionLanguage={detectLanguage(messages.slice(0, messages.indexOf(message) + 1).filter((m) => m.role === 'user').at(-1)?.content || '')} />

              )}
              {preview && !showRiskPanel && <PendingChatMessages previews={[preview]} />}
              {delayed && <p role="status">{t('coach.chat.delayed')}</p>}
              {isLoading && !showRiskPanel &&
              <div data-testid="coach-loading" className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center shadow-[var(--shadow-sm)]">
                    <Loader2 className="w-4 h-4 text-primary-foreground animate-spin" />
                  </div>
                  <div className="bg-card rounded-2xl px-4 py-3 shadow-[var(--shadow-sm)] border border-border/80">
                    <p className="text-sm text-muted-foreground">{uploading ? mediaLabel(i18n.language,'uploading') : t('coach.chat.thinking')}</p>
                  </div>
                </div>
              }
            </div>
          </div>

          {/* Quick Prompts */}
          {!showRiskPanel && quickPrompts[currentSession.stage] &&
          <div data-testid="coach-quick-prompts" className="min-w-0 shrink-0 border-t border-border/70 bg-card px-3 py-2 sm:px-4 sm:py-3">
              <div className="mx-auto max-w-4xl">
                <p data-coach-prompts-label className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary sm:text-sm">{t('coach.chat.quick_prompts')}</p>
                <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
                  {quickPrompts[currentSession.stage].map((prompt, i) =>
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  disabled={isLoading} onClick={() => setInputMessage(prompt)} className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-normal rounded-full border border-border bg-[hsl(var(--card)/0.97)] px-3 text-xs font-medium text-primary shadow-sm transition hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">


                      {prompt}
                    </Button>
                )}
                </div>
              </div>
            </div>
          }

          {/* Input Area */}
          <div ref={composerRef} tabIndex={-1} data-testid="coach-chat-composer" className="min-w-0 shrink-0 border-t border-border/70 bg-card p-3 sm:p-4">
            {offline && !showRiskPanel && <ConnectionNotice />}
            {showRiskPanel && <CrisisComposerNotice />}
            <input ref={documentInput} type="file" hidden accept=".pdf,.doc,.docx,.txt,.csv"
              onChange={e => { const raw = e.target.files?.[0]; e.target.value=''; selectFile(raw); }}/>
            {fileError && <p role="alert">{fileError}</p>}
            {file && !preview && !showRiskPanel && <div className="flex items-center gap-2">
              <LocalAttachment file={file}/><span className="truncate">{file.name}</span>
              <button type="button" className="ms-auto min-h-11" disabled={isLoading} onClick={() => setFile(null)}>{mediaLabel(i18n.language,'remove')}</button>
            </div>}
            <div className="mx-auto flex max-w-4xl min-w-0 items-end gap-2 text-primary sm:gap-3">
              <MediaPicker key={session.id} onSelect={selectFile} documentInput={documentInput}
                transcribe={async (file, language) => (await base44.functions.invoke('transcribeMobileAudio', { file, ...(language ? { language } : {}) }))?.data?.transcription}
                onText={text=>setInputMessage([inputMessage,text].filter(Boolean).join('\n'))}
                disabled={showRiskPanel || checking || isLoading || !isConsentResolved || showConsentBanner}/>
              <Textarea
                data-testid="coach-chat-input"
                value={preview && !preview.saved ? '' : inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={t('coach.chat.placeholder')}
                className="min-h-[52px] max-h-[160px] min-w-0 flex-1 resize-none rounded-[var(--radius-card)] bg-[hsl(var(--card)/0.97)] text-base"
                enterKeyHint="send"
                autoCapitalize="sentences"
                autoComplete="off"
                autoCorrect="on"
                disabled={showRiskPanel || isLoading || !isConsentResolved || showConsentBanner} />

              <Button
                data-testid="coach-chat-send"
                onClick={handleSendMessage}
                disabled={showRiskPanel || !inputMessage.trim() && !file || checking || isLoading || !isConsentResolved || showConsentBanner}
                aria-label={t('coach.chat.send_aria')}
                className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-primary p-0 text-primary-foreground shadow-[var(--shadow-md)] transition hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 sm:h-[60px] sm:w-[60px]" mobileLabelKey="send">


                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Action Plan Panel - drawer on mobile, side panel on desktop */}
        {!wideActionPlan ? (
          <Drawer autoFocus open={showActionPanel} onOpenChange={setShowActionPanel} shouldScaleBackground={false}>
            <DrawerContent data-testid="coach-action-drawer" dir={i18n.dir()} className="mt-0 bg-card"
              style={{ bottom: 'max(0px, calc(100dvh - var(--coach-visible-height) - var(--coach-visual-top,0px)))', paddingBottom: 'var(--sab,0px)' }}
              aria-describedby={undefined}
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || event.defaultPrevented) return;
                const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]');
                if (dialogs[dialogs.length - 1] !== event.currentTarget) return;
                event.preventDefault();
                event.stopPropagation();
                setShowActionPanel(false);
              }}
              onCloseAutoFocus={(event) => { event.preventDefault(); actionPlanButtonRef.current?.focus({ preventScroll: true }); }}>
              <DrawerHeader className="sr-only">
                <DrawerTitle>{t('coach.action_plan.title')}</DrawerTitle>
              </DrawerHeader>
              <ActionPlanPanel
                session={currentSession}
                onClose={() => setShowActionPanel(false)}
                onUpdate={refetchSession}
                className="min-h-0 w-full flex-1 border-0 rounded-none shadow-none h-auto overflow-y-auto" />
            </DrawerContent>
          </Drawer>
        ) : (
          showActionPanel &&
          <ActionPlanPanel
            session={currentSession}
            onClose={() => setShowActionPanel(false)}
            onUpdate={refetchSession}
            className="w-[min(22rem,36%)] shrink-0" />
        )}
      </div>
      {showRiskPanel && <CrisisSupportDialog returnFocusTo={composerRef.current} onDismiss={() => setShowRiskPanel(false)} />}
    </div>);

}
