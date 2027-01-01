import JournalPracticeTasks from './JournalPracticeTasks';
import { journalLabels } from '../i18n/journalUiTranslations';
import { journalQuestions } from './journalQuestions';
import { useMemberOptions } from '@/hooks/useMemberOptions';
import { KeepDraft } from '../ui/ReloadDraft';
import { activeOnly } from '@/lib/goalProgress';
import MediaPicker from '../media/MediaPicker.jsx';
import { prepareAttachment } from '../chat/utils/fileValidation.js';
import { journalDraftSession, readJournalDraft, clearSavedJournalDraft } from '@/lib/journalDraftSession';
import { newJournalWrite, saveJournalEntry } from '@/lib/journalWrite';
import { saveJournalEdit, rebaseJournalDraft } from '@/lib/journalConcurrentEdit';
import { emitInvalidation } from '@/components/utils/crossTabSync';
import { getRuntimeRecoveryCopy } from '@/lib/runtimeRecoveryCopy';
import { getMobileUxCopy } from '@/lib/mobileUxCopy';
import { uploadPrivateAttachment } from '@/lib/privateAttachments';
import PrivateAttachmentMedia from '@/components/PrivateAttachmentMedia';
import PremiumDialog from '@/components/ui/PremiumDialog';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAuthError } from '../utils/authErrorHandler';
import AuthErrorBanner from '../utils/AuthErrorBanner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import BottomSheetSelect from '@/components/ui/bottom-sheet-select';
import { X, Image as ImageIcon, Trash2, Plus, Sparkles, Brain, Lightbulb, Target, Loader2, Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import JournalRichTextEditor from './JournalRichTextEditor';
import { journalAnxiety } from './journalPresentation';
import { sanitizeJournalRichText } from './journalRichText';
import AiJournalSuggestions from './AiJournalSuggestions';
import AiDistortionAnalysis from './AiDistortionAnalysis';
import { safeInvokeLLM } from '../utils/safeInvokeLLM';
import { localizeJournalTemplate } from './journalTemplateCatalog';

const positiveEmotions = [
  ['Grateful', 'grateful'], ['Calm', 'calm'], ['Happy', 'happy'], ['Hopeful', 'hopeful'], ['Relieved', 'relieved'],
];

const commonEmotions = [
  ['Anxious', 'anxious'], ['Sad', 'sad'], ['Angry', 'angry'], ['Frustrated', 'frustrated'],
  ['Overwhelmed', 'overwhelmed'], ['Guilty', 'guilty'], ['Ashamed', 'ashamed'], ['Hopeless', 'hopeless'],
  ['Worried', 'worried'], ['Fearful', 'fearful'], ['Irritated', 'irritated'], ['Lonely', 'lonely']
];

const RICH_TEXT_FIELDS = ['situation', 'automatic_thoughts', 'evidence_for', 'evidence_against', 'balanced_thought'];
function sanitizeJournalRichTextFields(data) {
  const sanitized = { ...data };
  // Normalize legacy nonbreaking HTML spaces only for persistence/cache snapshots.
  // Changing them in onChange makes the controlled editor repeatedly replace
  // its own HTML, blocking typing. Sanitization still runs on every edit.
  for (const field of RICH_TEXT_FIELDS) {
    sanitized[field] = sanitizeJournalRichText(data?.[field]).replace(/&nbsp;/g, ' ');
  }
  return sanitized;
}

// Keep the key in the edit baseline so members can add an explicit rating.
function normalizeIntensity(value) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return '';
  return Math.max(1, Math.min(10, Number(value)));
}

// The editor may represent an empty value as markup or nonbreaking spaces.
function hasJournalText(html) {
  return /[^\s\u200B-\u200F\u2060\uFEFF]/u.test(
    String(html ?? '').replace(/<[^>]*>|&nbsp;/giu, '')
  );
}

function normalizeJournalForm(data) {
  return {
    ...sanitizeJournalRichTextFields(data),
    emotion_intensity: normalizeIntensity(data.emotion_intensity),
    outcome_emotion_intensity: normalizeIntensity(data.outcome_emotion_intensity)
  };
}

const cognitiveDistortions = [
  ['All-or-Nothing Thinking', 'all_or_nothing_thinking'],
  ['Overgeneralization', 'overgeneralization'],
  ['Mental Filter', 'mental_filter'],
  ['Catastrophizing', 'catastrophizing'],
  ['Mind Reading', 'mind_reading'],
  ['Fortune Telling', 'fortune_telling'],
  ['Emotional Reasoning', 'emotional_reasoning'],
  ['Should Statements', 'should_statements'],
  ['Labeling', 'labeling'],
  ['Personalization', 'personalization']
];

function IntensityInput({ optional, label, value, onChange }) {
  const { t } = useTranslation();
  const update = event => onChange(event.target.value === '' ? '' : Number(event.target.value));
  if (optional) {
    return (
      <BottomSheetSelect title={label} ariaLabel={label} value={String(value)}
        onValueChange={choice => onChange(choice === '' ? '' : Number(choice))}
        options={[
          { value: '', label: t('journal_ui.form.unrated') },
          ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))
        ]} />
    );
  }
  return (
    <div className="flex items-center gap-4">
      <input type="range" min="1" max="10" value={value} onChange={update} className="flex-1"
        aria-label={label} aria-valuetext={t('journal_ui.form.intensity_value', { value })} />
      <span className="text-2xl font-bold text-primary w-12 text-center">{value}</span>
    </div>
  );
}

export default function ThoughtRecordForm({ slot, recovered, userId, entry, template, templates = [], onClose, initialSituation = '', returnFocusTo }) {
  const { ai, personal } = useMemberOptions();
  const { t, i18n } = useTranslation();
  const copy = getMobileUxCopy(i18n.resolvedLanguage || i18n.language);
  const recoveryCopy = getRuntimeRecoveryCopy(i18n.resolvedLanguage || i18n.language);
  const draftKey = entry?.id || recovered?.key || `new:${template?.id || template?.entry_type || 'cbt_standard'}`;
  const draftLease = React.useMemo(() => journalDraftSession.forUser(userId), [userId]);
  const [restoredDraft] = useState(() => readJournalDraft(draftLease, draftKey) || (recovered && {
    ...recovered,
    step: Math.max(1, Math.min(5, recovered.step || 1)),
    writeOperation: { requestId: recovered.requestId, state: 'new', entryId: null },
  }));
  const [writeOperation] = useState(() => restoredDraft?.writeOperation || newJournalWrite());
  const languageName = t('journal_ui.ai.language_name');
  const [step, setStep] = useState(restoredDraft?.step || 1);
  const [dialogNode, setDialogNode] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(() => localizeJournalTemplate(
    (restoredDraft?.formData?.template_id ? templates.find(item => item.id === restoredDraft.formData.template_id) : null) || template || (entry?.template_id ? (templates || []).find(item => item.id === entry.template_id) : null),
    t
  ));
  const [uploadError, setUploadError] = useState(null);
  const buildEntryForm = (source) => ({
    entry_type: source?.entry_type || template?.entry_type || 'cbt_standard',
    template_id: source?.template_id || template?.id || null,
    template_name: source?.template_name || localizeJournalTemplate(template, t)?.name || null,
    situation: sanitizeJournalRichText(source?.situation || initialSituation || ''),
    automatic_thoughts: sanitizeJournalRichText(source?.automatic_thoughts || ''),
    emotions: source?.emotions || [],
    emotion_intensity: source ? (source.emotion_intensity ?? '') : 5,
    cognitive_distortions: source?.cognitive_distortions || [],
    evidence_for: sanitizeJournalRichText(source?.evidence_for || ''),
    evidence_against: sanitizeJournalRichText(source?.evidence_against || ''),
    balanced_thought: sanitizeJournalRichText(source?.balanced_thought || ''),
    outcome_emotion_intensity: source ? (source.outcome_emotion_intensity ?? '') : 5,
    // Keep legacy answers and drafts tied to the questions members saw.
    custom_fields: source?.custom_fields || (!source && !restoredDraft && template?.is_default &&
      ['gratitude', 'anxiety_log', 'mood_journal'].includes(template.entry_type) ? { prompt_version: 1 } : {}),
    tags: source?.tags || [],
    images: source?.images || [],
    audio_notes: source?.audio_notes || [],
    linked_goal_id: source?.linked_goal_id || null
  });
  // Keep the original edit baseline when the dialog closes and reopens.
  // Saved entries and their edit baselines stay in memory only.
  const [editBaseline, setEditBaseline] = useState(() => entry
    ? restoredDraft?.editBaseline || normalizeJournalForm(buildEntryForm(entry))
    : null);
  const [formData, setFormData] = useState(() => ({
    ...buildEntryForm(entry), ...(restoredDraft?.formData || {})
  }));

  const prompts = journalQuestions(formData, i18n.resolvedLanguage || i18n.language);
  const showPatterns = !prompts || formData.entry_type === 'anxiety_log';
  const emotions = prompts ? [...positiveEmotions, ...commonEmotions] : commonEmotions;
  const otherEmotions = journalLabels(formData.emotions, 'en').filter(label =>
    !emotions.some(([name]) => name === label)
  );
  const builtInTitle = { gratitude: 'gratitude', anxiety_log: 'anxiety', mood_journal: 'mood' }[formData.entry_type];
  const title = prompts ? t('journal_ui.templates.default.' + builtInTitle + '.name')
    : selectedTemplate?.name || t('journal_ui.form.title');

  const snapshot = React.useMemo(() => ({
    key: draftKey, requestId: writeOperation.requestId, step,
    formData: { ...formData, images: [], audio_notes: [], linked_goal_id: null }
  }), [draftKey, writeOperation, step, formData]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(false);
  const [savedEntry, setSavedEntry] = useState(null);
  const [showDistortionAnalysis, setShowDistortionAnalysis] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [editConflict, setEditConflict] = useState(null);
  const [showAuthError, setShowAuthError] = useState(false);
  const saveErrorRef = React.useRef(null);
  const isSavingRef = React.useRef(false);
  const abortControllerRef = React.useRef(null);
  const mountedRef = React.useRef(true);

  useEffect(() => {
    if (saveError) {
      saveErrorRef.current?.focus({ preventScroll: true });
      saveErrorRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [saveError]);

  useEffect(() => {
    if (!savedEntry && step < 6) {
      draftLease.write(draftKey, JSON.stringify({ formData, step, writeOperation, editBaseline }));
    }
  }, [draftLease, draftKey, formData, step, savedEntry, writeOperation, editBaseline]);

  const userQuery = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 300000
  });
  const memberId = userQuery.data?.id;
  const { data: goals } = useQuery({
    queryKey: ['activeGoals', memberId],
    queryFn: () => base44.entities.Goal.filter({ created_by_id: memberId, status: 'active' }),
    select: activeOnly,
    refetchOnMount: 'always',
    enabled: Boolean(memberId),
    initialData: []
  });

  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: (data) => {
      const validatedData = normalizeJournalForm(data);
      return entry
        ? saveJournalEdit(base44.entities.ThoughtJournal, {
          id: entry.id, ownerId: memberId, baseline: editBaseline,
          data: validatedData, normalize: record => normalizeJournalForm(buildEntryForm(record)),
        })
        : saveJournalEntry(base44.entities.ThoughtJournal, {
          ownerId: memberId,
          operation: writeOperation,
          data: validatedData,
          readOperation: () => readJournalDraft(draftLease, draftKey)?.writeOperation,
          persist: operation => {
            const draft = readJournalDraft(draftLease, draftKey);
            if (draft?.writeOperation?.requestId === operation.requestId) {
              draftLease.write(draftKey, JSON.stringify({ ...draft, writeOperation: operation }));
            }
          },
        });
    },
    onMutate: async (data) => {
      // Existing records need a fresh preflight. Avoid showing an unconfirmed
      // optimistic overwrite or rolling back another tab's newer snapshot.
      if (entry) return { snapshots: [] };
      // Cancel outgoing refetches
      const journalKey = ['thoughtJournals', memberId];
      await queryClient.cancelQueries({ queryKey: journalKey });

      // Snapshot previous values
      const snapshots = queryClient.getQueriesData({ queryKey: journalKey });

      // Optimistic creation retains the existing single-draft behavior.
      const optimisticEntry = {
        id: 'temp-' + Date.now(),
        ...normalizeJournalForm(data),
        created_date: new Date().toISOString()
      };
      queryClient.setQueriesData({ queryKey: journalKey }, (old) => [optimisticEntry, ...(old || [])]);

      return { snapshots };
    },
    onSuccess: (data, submittedData) => {
      clearSavedJournalDraft(draftLease, draftKey, submittedData, writeOperation.requestId);
      emitInvalidation([['thoughtJournals']]);
      emitInvalidation([['linkedJournalEntries']]);
      emitInvalidation([['memberActivity']]);
      if (!mountedRef.current) return;
      isSavingRef.current = false;
      
      // Update with real data
      setSavedEntry(data);
      setStep(6);
    },
    onError: (error, variables, context) => {
      if (!mountedRef.current) return;
      isSavingRef.current = false;
      
      // Rollback on error
      context?.snapshots?.forEach(([key, value]) => queryClient.setQueryData(key, value));
      setStep(5);
      
      if (error?.code === 'JOURNAL_EDIT_CONFLICT') {
        setEditConflict(error);
        setSaveError(recoveryCopy.editConflict);
      } else if (error?.code === 'JOURNAL_EDIT_MISSING') {
        setSaveError(recoveryCopy.editMissing);
      } else if (isAuthError(error)) {
        setShowAuthError(true);
      } else {
        setSaveError((error?.code === 'JOURNAL_SAVE_UNCONFIRMED' || (!entry && writeOperation.state === 'unconfirmed')) ? recoveryCopy.saveUnconfirmed : t('journal_ui.form.save_error'));
      }
    },
    onSettled: () => {
      // Refresh after a submitted write even if the user dismissed the form.
      queryClient.invalidateQueries({ queryKey: ['thoughtJournals'] });
      queryClient.invalidateQueries({ queryKey: ['linkedJournalEntries'] });
      queryClient.invalidateQueries({ queryKey: ['memberActivity'] });
    }
  });

  const analyzeEntry = async () => {
    // Abort any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    
    setIsAnalyzing(true);
    setAnalysisError(false);
    try {
      const prompt = `Analyze this journal entry and provide supportive, non-diagnostic insights.
Write every user-visible field only in ${languageName}. Do not mix languages and do not expose JSON keys.

Entry:

**${prompts?.situation || 'Situation:'}** ${formData.situation}
**${prompts?.automatic_thoughts || 'Automatic Thoughts:'}** ${formData.automatic_thoughts}
**Emotions:** ${formData.emotions.join(', ')}
${formData.emotion_intensity ? '**Intensity:** ' + formData.emotion_intensity + '/10' : ''}
**Cognitive Distortions:** ${formData.cognitive_distortions.join(', ')}
**${prompts?.evidence_for || 'Evidence For:'}** ${formData.evidence_for}
**${prompts?.evidence_against || 'Evidence Against:'}** ${formData.evidence_against}
**${prompts?.balanced_thought || 'Balanced Thought:'}** ${formData.balanced_thought}

Provide:
1. **Sentiment Analysis**: Overall emotional tone and patterns
2. **Suggested Tags**: 3-5 relevant tags based on themes (e.g., "work stress", "relationships", "self-worth")
3. **Recommended Exercises**: Suggest 2-3 specific CBT exercise categories that would help
4. **Key Insight**: One encouraging insight about their thought process`;

      const response = await safeInvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            sentiment: {
              type: "object",
              properties: {
                overall_tone: { type: "string" },
                emotional_shift: { type: "string" },
                patterns_noticed: { type: "array", items: { type: "string" } }
              }
            },
            suggested_tags: {
              type: "array",
              items: { type: "string" }
            },
            recommended_exercises: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  reason: { type: "string" }
                }
              }
            },
            key_insight: { type: "string" }
          }
        }
      }, true);

      if (!mountedRef.current) return;
      if (!response?.sentiment || !response?.key_insight) throw new Error('Invalid journal analysis response');
      setAiAnalysis(response);
    } catch (error) {
      if (error.name === 'AbortError') return;
      console.error('Analysis failed:', error);
      if (!mountedRef.current) return;
      setAnalysisError(true);
      if (isAuthError(error)) {
        setShowAuthError(true);
      }
    } finally {
      if (mountedRef.current) {
        setIsAnalyzing(false);
      }
    }
  };

  const uploadingRef = React.useRef(false);
  const handleFileUpload = async (file, type) => {
    if (!file || uploadingRef.current || isSavingRef.current || !mountedRef.current) return;
    uploadingRef.current = true;
    setUploadingFile(true);
    setUploadError(null);
    try {
      await validateAndUpload(file,type);
    } catch {
      if (mountedRef.current) setUploadError(t('journal_ui.form.upload_error'));
    } finally {
      uploadingRef.current = false;
      if (mountedRef.current) setUploadingFile(false);
    }
  };
  const validateAndUpload = async (file, type) => {
    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (type === 'image') {
      const prepared = await prepareAttachment(file, maxSize);
      if (!mountedRef.current) return;
      if (!prepared.valid) {
        setUploadError(t(prepared.reason === 'too_large' ? 'journal_ui.form.file_too_large' : 'journal_ui.form.invalid_image'));
        return;
      }
      file = prepared.file;
    }
    if (file.size > maxSize) {
      setUploadError(t('journal_ui.form.file_too_large'));
      return;
    }

    // Validate file type
    const validImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const validAudioTypes = ['audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm'];
    
    if (type === 'image' && !validImageTypes.includes(file.type)) {
      setUploadError(t('journal_ui.form.invalid_image'));
      return;
    }
    
    if (type === 'audio' && !validAudioTypes.includes(file.type)) {
      setUploadError(t('journal_ui.form.invalid_audio'));
      return;
    }

    if (!mountedRef.current || navigator.onLine === false) throw new Error('offline');
    const { file_ref } = await uploadPrivateAttachment(base44, file);
    if (!mountedRef.current) return;
    if (type === 'image') {
      setFormData(prev => ({
        ...prev,
        images: [...(prev.images || []), file_ref]
      }));
    } else if (type === 'audio') {
      setFormData(prev => ({
        ...prev,
        audio_notes: [...(prev.audio_notes || []), file_ref]
      }));
    }
  };

  const removeFile = (index, type) => {
    if (type === 'image') {
      setFormData(prev => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== index)
      }));
    } else if (type === 'audio') {
      setFormData(prev => ({
        ...prev,
        audio_notes: prev.audio_notes.filter((_, i) => i !== index)
      }));
    }
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      // Invalidate queries when form closes
      queryClient.invalidateQueries({ queryKey: ['thoughtJournals'] });
      queryClient.invalidateQueries({ queryKey: ['memberActivity'] });
    };
  }, [queryClient]);

  // Each step mounts new editors; associate their visible labels and keep
  // formatting controls readable to keyboard and screen-reader users.
  useEffect(() => {
    const dialog = dialogNode;
    dialog?.querySelector('[data-ui="card-content"]')?.scrollTo({ top: 0 });
    dialog?.querySelectorAll('[data-journal-field]').forEach(field => {
      const editor = field.querySelector('.ql-editor');
      editor?.setAttribute('inputmode', 'text');
      editor?.setAttribute('role', 'textbox');
      editor?.setAttribute('aria-multiline', 'true');
      editor?.setAttribute('dir', 'auto');
      editor?.setAttribute('aria-labelledby', `journal-${field.getAttribute('data-journal-field')}-label`);
    });
    const formats = { 'ql-bold': 'bold', 'ql-italic': 'italic', 'ql-underline': 'underline', 'ql-clean': 'clear' };
    dialog?.querySelectorAll('.ql-toolbar button').forEach(button => {
      const format = button.classList.contains('ql-list')
        ? button.getAttribute('value') === 'ordered' ? 'numbers' : 'bullets'
        : Object.entries(formats).find(([className]) => button.classList.contains(className))?.[1];
      if (format) button.setAttribute('aria-label', t(`journal_ui.form.format_${format}`));
    });
  }, [step, t, dialogNode]);

  const toggleItem = (field, item) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(item)
        ? prev[field].filter(i => i !== item)
        : [...prev[field], item]
    }));
  };

  return (
    <>
      <PremiumDialog localEscape onClose={onClose} label={title}
        returnFocusTo={returnFocusTo}
        id="journal-record-dialog" data-testid="journal-record-form"
        className="journal-dialog fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-entry-form-title"
        aria-describedby="journal-entry-form-description"
      >
        <Card ref={setDialogNode} className="my-0 flex max-h-[100dvh] w-full max-w-2xl flex-col overflow-hidden rounded-b-none rounded-t-[28px] border-border/70 bg-[hsl(var(--card)/0.97)] shadow-2xl sm:my-8 sm:max-h-[calc(100dvh-4rem)] sm:rounded-[28px]">
          <CardHeader className="shrink-0 border-b border-border bg-secondary/70 p-4 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle id="journal-entry-form-title" className="text-lg font-bold text-primary sm:text-xl">
                  {title}
                </CardTitle>
                <p id="journal-entry-form-description" aria-live="polite" className="mt-1 text-sm font-medium text-muted-foreground">
                  {t('journal_ui.form.step', { step, total: 6 })}
                </p>
                {selectedTemplate?.description && (
                  <p className="mt-1 break-words text-sm text-muted-foreground" dir="auto">{selectedTemplate.description}</p>
                )}
              </div>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11 rounded-full" onClick={onClose} aria-label={t('journal_ui.common.close_aria')}>
                <X className="h-5 w-5" />
              </Button>
            </div>
          </CardHeader>
          {step < 6 && <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
            <p className="flex-1">{copy.draft}</p>
            <Button type="button" variant="ghost" disabled={saveMutation.isPending} onClick={() => { slot?.clear(writeOperation.requestId); draftLease.forget(draftKey); onClose(); }}>{copy.discard}</Button>
          </div>}
          <CardContent data-testid="journal-record-content" data-step={step} aria-busy={saveMutation.isPending} className="flex-1 overflow-y-auto p-4 pb-[calc(1rem+var(--sab,0px))] sm:p-6">
          {!entry && slot && step < 6 && writeOperation.state === 'new' && !saveMutation.isPending &&
            <KeepDraft slot={slot} restored={slot.matches(writeOperation.requestId)} language={i18n.language} value={snapshot} />}
          {showAuthError && <AuthErrorBanner inline expectedUserId={userId} onRecovered={() => { setShowAuthError(false); setSaveError(null); }} onDismiss={() => setShowAuthError(false)} />}
          {step === 1 && (
            <div className="space-y-6">
              {/* Template Selection */}
              {!entry && !template && templates.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    {t('journal_ui.form.choose_template')}
                  </label>
                  <BottomSheetSelect
                    autoFocus
                    value={selectedTemplate?.id || 'none'}
                    onValueChange={(value) => {
                      const tmpl = localizeJournalTemplate(templates.find(item => item.id === value), t);
                      setSelectedTemplate(tmpl || null);
                      if (tmpl) {
                        setFormData({
                          ...formData,
                          entry_type: tmpl.entry_type,
                          template_id: tmpl.id,
                          template_name: tmpl.name
                        });
                      }
                    }}
                    options={[
                      { value: 'none', label: t('journal_ui.form.standard_format') },
                      ...templates.map((tmpl) => {
                        const localizedTemplate = localizeJournalTemplate(tmpl, t);
                        return { value: tmpl.id, label: localizedTemplate.name };
                      })
                    ]}
                    placeholder={t('journal_ui.form.standard_format')}
                    title={t('journal_ui.form.choose_template')}
                  />
                </div>
              )}

              <div key="situation-editor">
                <label id="journal-situation-label" className="text-sm font-medium text-foreground mb-2 block">
                  {prompts?.situation || t('journal_ui.form.situation_label')}
                </label>
                <div data-journal-field="situation" className="border border-border/70 rounded-xl overflow-hidden bg-card">
                  <JournalRichTextEditor
                    labelledBy="journal-situation-label"
                    value={formData.situation || ''}
                    onChange={(value) => setFormData(prev => ({ ...prev, situation: sanitizeJournalRichText(value) }))}
                    placeholder={prompts ? '' : t('journal_ui.form.situation_placeholder')}
                  />
                </div>
              </div>

              <div key="thoughts-editor">
                <label id="journal-automatic_thoughts-label" className="text-sm font-medium text-foreground mb-2 block">
                  {prompts?.automatic_thoughts || t('journal_ui.form.thoughts_label')}
                </label>
                <div data-journal-field="automatic_thoughts" className="border border-border/70 rounded-xl overflow-hidden bg-card">
                  <JournalRichTextEditor
                    labelledBy="journal-automatic_thoughts-label"
                    value={formData.automatic_thoughts || ''}
                    onChange={(value) => setFormData(prev => ({ ...prev, automatic_thoughts: sanitizeJournalRichText(value) }))}
                    placeholder={prompts ? '' : t('journal_ui.form.thoughts_placeholder')}
                  />
                </div>
              </div>

              <Button
                onClick={() => setStep(2)}
                disabled={!hasJournalText(formData.situation) ||
                  ((!editBaseline || hasJournalText(editBaseline.automatic_thoughts)) &&
                    !hasJournalText(formData.automatic_thoughts))}
                className="w-full py-6 rounded-xl"
              >
                {t('journal_ui.common.continue')}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium text-foreground mb-3 block">
                  {t('journal_ui.form.emotions_label')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {emotions.map(([emotion, emotionKey]) => (
                    <button
                      type="button"
                      key={emotion}
                      aria-pressed={formData.emotions.includes(emotion)}
                      className={cn('min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        formData.emotions.includes(emotion) ? 'border-border bg-primary text-primary-foreground' : 'border-border bg-[hsl(var(--card)/0.97)] text-primary hover:bg-secondary/70')}
                      onClick={() => toggleItem('emotions', emotion)}
                    >
                      {t(`journal_ui.taxonomy.emotions.${emotionKey}`)}
                    </button>
                  ))}
                  {journalLabels(otherEmotions, i18n.language).map(label => (
                    <span key={label} dir="auto" className="inline-flex min-h-11 max-w-full items-center rounded-full border bg-secondary px-4 py-2 text-sm font-semibold [overflow-wrap:anywhere]">
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {journalAnxiety(entry) !== null && (
                <p className="text-sm font-medium">{t('journal_ui.cards.anxiety_rating', { value: journalAnxiety(entry) })}</p>
              )}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t('journal_ui.form.intensity_label')}
                </label>
                <IntensityInput optional={Boolean(entry && entry.emotion_intensity == null)}
                  label={t('journal_ui.form.intensity_aria')} value={formData.emotion_intensity}
                  onChange={value => setFormData({ ...formData, emotion_intensity: value })} />
              </div>

              <div className="flex gap-3">
                <Button onClick={() => setStep(1)} variant="outline" className="flex-1">
                  {t('journal_ui.common.back')}
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  className="flex-1"
                >
                  {t('journal_ui.common.continue')}
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {/* AI Distortion Analysis */}
              {showPatterns && ai && hasJournalText(formData.situation) && hasJournalText(formData.automatic_thoughts) && !showDistortionAnalysis && (
                <div className="bg-secondary/40 p-4 rounded-[var(--radius-control)] border border-border/70">
                  <div className="text-center">
                    <Brain className="w-12 h-12 text-amber-600 mx-auto mb-2" />
                    <h4 className="font-semibold text-foreground mb-1">{t('journal_ui.form.distortion_title')}</h4>
                    <p className="text-sm text-muted-foreground mb-3">
                      {t('journal_ui.form.distortion_description')}
                    </p>
                    <Button
                      onClick={() => setShowDistortionAnalysis(true)}
                      variant="outline"
                      className="border-border hover:bg-secondary/70"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      {t('journal_ui.form.analyze_thoughts')}
                    </Button>
                  </div>
                </div>
              )}

              {showPatterns && ai && showDistortionAnalysis && (
                <AiDistortionAnalysis 
                  entry={formData}
                  onApplyDistortions={(distortions, reframe) => {
                    setFormData(prev => ({
                      ...prev,
                      cognitive_distortions: distortions,
                      balanced_thought: reframe || prev.balanced_thought
                    }));
                    setShowDistortionAnalysis(false);
                  }}
                />
              )}

              {showPatterns && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-3 block">
                    {t('journal_ui.form.patterns_optional')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {cognitiveDistortions.map(([distortion, distortionKey]) => (
                      <button
                        type="button"
                        key={distortion}
                        aria-pressed={formData.cognitive_distortions.includes(distortion)}
                        className={cn(
                          'min-h-11 rounded-full border px-3 py-2 text-xs font-semibold transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                          formData.cognitive_distortions.includes(distortion)
                            ? 'border-border bg-primary text-primary-foreground'
                            : 'border-border bg-[hsl(var(--card)/0.97)] text-primary hover:bg-secondary/70'
                        )}
                        onClick={() => toggleItem('cognitive_distortions', distortion)}
                      >
                        {t(`journal_ui.taxonomy.distortions.${distortionKey}`)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label id="journal-evidence_for-label" className="text-sm font-medium text-foreground mb-2 block">
                  {prompts?.evidence_for || t('journal_ui.form.evidence_for')}
                </label>
                <div data-journal-field="evidence_for" className="border border-border/70 rounded-xl overflow-hidden bg-card">
                  <JournalRichTextEditor
                    labelledBy="journal-evidence_for-label"
                    value={formData.evidence_for || ''}
                    onChange={(value) => setFormData({ ...formData, evidence_for: sanitizeJournalRichText(value) })}
                    placeholder={prompts ? '' : t('journal_ui.form.evidence_for_placeholder')}
                  />
                </div>
              </div>

              <div>
                <label id="journal-evidence_against-label" className="text-sm font-medium text-foreground mb-2 block">
                  {prompts?.evidence_against || t('journal_ui.form.evidence_against')}
                </label>
                <div data-journal-field="evidence_against" className="border border-border/70 rounded-xl overflow-hidden bg-card">
                  <JournalRichTextEditor
                    labelledBy="journal-evidence_against-label"
                    value={formData.evidence_against || ''}
                    onChange={(value) => setFormData({ ...formData, evidence_against: sanitizeJournalRichText(value) })}
                    placeholder={prompts ? '' : t('journal_ui.form.evidence_against_placeholder')}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={() => setStep(2)} variant="outline" className="flex-1">
                  {t('journal_ui.common.back')}
                </Button>
                <Button onClick={() => setStep(4)} className="min-h-11 flex-1 bg-primary hover:bg-primary/90">
                  {t('journal_ui.common.continue')}
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <label id="journal-balanced_thought-label" className="text-sm font-medium text-foreground mb-2 block">
                  {prompts?.balanced_thought || t('journal_ui.form.balanced_label')}
                </label>
                <div data-journal-field="balanced_thought" className="border border-border/70 rounded-xl overflow-hidden bg-card">
                  <JournalRichTextEditor
                    labelledBy="journal-balanced_thought-label"
                    value={formData.balanced_thought || ''}
                    onChange={(value) => setFormData({ ...formData, balanced_thought: sanitizeJournalRichText(value) })}
                    placeholder={prompts ? '' : t('journal_ui.form.balanced_placeholder')}
                  />
                </div>
              </div>

              <JournalPracticeTasks tasks={entry?.homework_tasks} />

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t('journal_ui.form.outcome_intensity')}
                </label>
                <IntensityInput optional={Boolean(entry && entry.outcome_emotion_intensity == null)}
                  label={t('journal_ui.form.outcome_intensity')} value={formData.outcome_emotion_intensity}
                  onChange={value => setFormData({ ...formData, outcome_emotion_intensity: value })} />
              </div>

              <div className="flex gap-3">
                <Button onClick={() => setStep(3)} variant="outline" className="flex-1">
                  {t('journal_ui.common.back')}
                </Button>
                <Button
                  onClick={() => setStep(5)}
                  className="min-h-11 flex-1"
                >
                  {t('journal_ui.common.continue')}
                </Button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              {analysisError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground">{t('journal_ui.common.ai_error')}</p>}
              {/* AI Analysis Section */}
              {ai && !aiAnalysis && !isAnalyzing && (
                <div className="bg-secondary/40 p-6 rounded-[var(--radius-card)] border border-border/70">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-primary/12 flex items-center justify-center mx-auto mb-3">
                      <Sparkles className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{t('journal_ui.form.ai_title')}</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {t('journal_ui.form.ai_description')}
                    </p>
                    <Button
                      onClick={analyzeEntry}
                      className="bg-primary hover:bg-primary/90"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      {t('journal_ui.form.analyze_entry')}
                    </Button>
                  </div>
                </div>
              )}

              {isAnalyzing && (
                <div className="bg-card p-8 rounded-[var(--radius-card)] border border-border/70 text-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">{t('journal_ui.form.analyzing')}</p>
                </div>
              )}

              {aiAnalysis && (
                <div className="space-y-4">
                  {/* Sentiment Analysis */}
                  <div className="bg-secondary/40 p-4 rounded-[var(--radius-control)] border border-border/70">
                    <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                      <Brain className="w-4 h-4 text-blue-600" />
                      {t('journal_ui.form.sentiment')}
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-foreground">
                        <span className="font-medium">{t('journal_ui.form.overall_tone')}:</span> {aiAnalysis.sentiment.overall_tone}
                      </p>
                      <p className="text-foreground">
                        <span className="font-medium">{t('journal_ui.form.emotional_shift')}:</span> {aiAnalysis.sentiment.emotional_shift}
                      </p>
                      {aiAnalysis.sentiment.patterns_noticed?.length > 0 && (
                        <div>
                          <p className="font-medium text-foreground mb-1">{t('journal_ui.form.patterns')}:</p>
                          <ul className="space-y-1">
                            {aiAnalysis.sentiment.patterns_noticed.map((pattern, i) => (
                              <li key={i} className="text-foreground text-xs flex items-start gap-1">
                                <span className="text-blue-600 mt-0.5">•</span>
                                {pattern}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Key Insight */}
                  <div className="bg-secondary/40 p-4 rounded-[var(--radius-control)] border border-border/70">
                    <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-accent" />
                      {t('journal_ui.form.key_insight')}
                    </h4>
                    <p className="text-sm text-foreground">{aiAnalysis.key_insight}</p>
                  </div>

                  {/* Recommended Exercises */}
                  {aiAnalysis.recommended_exercises?.length > 0 && (
                    <div className="bg-secondary/40 p-4 rounded-[var(--radius-control)] border border-border/70">
                      <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                        <Target className="w-4 h-4 text-orange-600" />
                        {t('journal_ui.form.recommended_practices')}
                      </h4>
                      <div className="space-y-2">
                        {aiAnalysis.recommended_exercises.map((rec, i) => (
                          <div key={i} className="surface-nested p-3 rounded-lg">
                            <p className="font-medium text-foreground text-sm capitalize">{rec.category}</p>
                            <p className="text-xs text-foreground mt-1">{rec.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Link to Goal */}
              {(goals.length > 0 || formData.linked_goal_id) && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block flex items-center gap-2">
                    <Link2 className="w-4 h-4" />
                    {t('journal_ui.form.link_goal')}
                  </label>
                  <BottomSheetSelect
                    autoFocus
                    value={formData.linked_goal_id || 'none'}
                    onValueChange={(value) => setFormData({ ...formData, linked_goal_id: value === 'none' ? null : value })}
                    options={[
                      { value: 'none', label: t('journal_ui.form.no_goal') },
                      ...(formData.linked_goal_id && !goals.some(goal => goal.id === formData.linked_goal_id)
                        ? [{ value: formData.linked_goal_id, label: t('journal_ui.form.previous_goal') }] : []),
                      ...goals.map((goal) => ({ value: goal.id, label: goal.title }))
                    ]}
                    placeholder={t('journal_ui.form.no_goal')}
                    title={t('journal_ui.form.link_goal')}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('journal_ui.form.goal_help')}
                  </p>
                </div>
              )}

              {/* Tags Section */}
              <div>
                <label htmlFor="journal-new-tag" className="text-sm font-medium text-foreground mb-2 block">
                  {t('journal_ui.form.tags')}
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.tags.map((tag) => (
                    <Badge
                      key={tag}
                      className="max-w-full bg-primary/12 text-primary pe-1 ps-3 py-1 flex items-center gap-1 border border-primary/12"
                    >
                      <span dir="auto" className="min-w-0 [overflow-wrap:anywhere]">{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="min-h-11 min-w-11 shrink-0 hover:bg-primary/10 rounded-full p-1"
                        aria-label={t('journal_ui.form.remove_tag_aria', { tag })}
                      >
                        <X className="w-3 h-3" />
                      <span className="mobile-action-label md:hidden">{t('journal_ui.common.remove')}</span></button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    id="journal-new-tag"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder={t('journal_ui.form.tag_placeholder')}
                    className="rounded-xl"
                    inputMode="text"
                  />
                  <Button onClick={addTag} variant="outline" size="icon" className="min-h-11 min-w-11" aria-label={t('journal_ui.form.add_tag_aria')} mobileLabelKey="add">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Media Attachments */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t('journal_ui.form.attachments')}
                </label>
                {uploadError && (
                  <div role="alert" className="mb-3 p-2 bg-destructive/10 border border-destructive/30 rounded-lg text-xs text-foreground">
                    {uploadError}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <MediaPicker journal disabled={uploadingFile} key={draftKey} onSelect={file => handleFileUpload(file, 'image')}/>
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('image-upload').click()}
                    disabled={uploadingFile}
                    className="min-w-0 flex-1"
                  >
                    <ImageIcon className="w-4 h-4 mr-2" />
                    {t('journal_ui.form.add_image')}
                  </Button>
                  <MediaPicker journal audioOnly disabled={uploadingFile} key={'audio-'+draftKey}
                    title={t('journal_ui.form.add_audio')} onSelect={file => handleFileUpload(file,'audio')}/>
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => { const file = event.target.files?.[0]; if (file) handleFileUpload(file, 'image'); event.target.value = ''; }}
                  />

                </div>

                {/* Display attached files */}
                {formData.images?.length > 0 && (
                  <div className="mt-3" data-testid="journal-image-attachments">
                    <p className="text-xs text-muted-foreground mb-2">{t('journal_ui.form.images')}:</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {formData.images.map((url, i) => (
                        <div key={i} className="min-w-0 space-y-2">
                          <PrivateAttachmentMedia reference={url} alt={`${t('journal_ui.form.images')} ${i + 1}`} className="w-full h-20 object-cover rounded-lg" />
                          <Button type="button" variant="outline" size="sm"
                            onClick={() => removeFile(i, 'image')}
                            className="min-h-11 w-full rounded-xl"
                            aria-label={t('journal_ui.common.delete_aria', { item: `${t('journal_ui.form.images')} ${i + 1}` })}
                          >
                            <Trash2 className="w-4 h-4 shrink-0" /><span className="whitespace-nowrap">{t('journal_ui.common.remove')}</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {formData.audio_notes?.length > 0 && (
                  <section className="mt-3 space-y-3" data-testid="journal-audio-attachments">
                    <h4 className="text-sm font-medium text-foreground">{t('journal_ui.cards.audio_notes')}</h4>
                    {formData.audio_notes.map((url, index) => (
                      <div key={`${url}-${index}`} className="min-w-0 rounded-xl border border-border bg-secondary/40 p-3 space-y-2">
                        <PrivateAttachmentMedia as="audio" reference={url} controls preload="metadata" className="h-11 w-full min-w-0" />
                        <Button type="button" variant="outline" size="sm" className="min-h-11 w-full rounded-xl"
                          onClick={() => removeFile(index, 'audio')}
                          aria-label={t('journal_ui.common.delete_aria', { item: `${t('journal_ui.cards.audio_notes')} ${index + 1}` })}>
                          <Trash2 className="w-4 h-4 shrink-0" />{t('journal_ui.common.remove')}
                        </Button>
                      </div>
                    ))}
                  </section>
                )}
              </div>

              {saveError && (
                <div ref={saveErrorRef} tabIndex={-1} role="alert" className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-foreground mb-3">
                  <span>{saveError}</span>
                  {editConflict && (
                    <Button type="button" variant="outline" className="mt-2 h-auto min-h-11 w-full whitespace-normal" onClick={() => {
                      const latest = editConflict.latest;
                      setFormData(previous => rebaseJournalDraft({
                        draft: previous, normalizedDraft: normalizeJournalForm(previous),
                        baseline: editBaseline, latest, conflicts: editConflict.fields,
                      }));
                      setEditBaseline(latest);
                      setEditConflict(null);
                      setSaveError(null);
                    }}>{recoveryCopy.resolveEditConflict}</Button>
                  )}
                </div>
              )}
              <div className="flex gap-3">
                <Button onClick={() => setStep(4)} variant="outline" className="flex-1" disabled={saveMutation.isPending}>
                  {t('journal_ui.common.back')}
                </Button>
                <Button
                  onClick={() => {
                    if (isSavingRef.current || saveMutation.isPending || uploadingFile || uploadingRef.current) return;
                    isSavingRef.current = true;
                    setSaveError(null);
                    setEditConflict(null);
                    
                    // Use a snapshot of formData at click time
                    const dataToSave = { ...formData };
                    // Never recover a second create from an ambiguous submission.
                    slot?.clear(writeOperation.requestId);
                    saveMutation.mutate(dataToSave);
                  }}
                  disabled={isSavingRef.current || saveMutation.isPending || uploadingFile}
                  className="flex-1 shadow-[var(--shadow-md)]"
                >
                  {saveMutation.isPending ? t('journal_ui.common.saving') : t('journal_ui.form.save_entry')}
                </Button>
              </div>
            </div>
          )}

          {step === 6 && savedEntry && savedEntry.id && (
            <div>
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/12 flex items-center justify-center mx-auto mb-3 shadow-[var(--shadow-md)]">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">{t('journal_ui.form.saved_title')}</h3>
                <p className="text-sm text-muted-foreground">{t('journal_ui.form.saved_description')}</p>
              </div>

              {ai && personal && <AiJournalSuggestions
                key={savedEntry.id}
                entry={savedEntry}
                onClose={onClose}
              />}
            </div>
          )}
        </CardContent>
      </Card>
      </PremiumDialog>
    </>
  );
}
