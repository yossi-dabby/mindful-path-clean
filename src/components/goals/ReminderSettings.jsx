import { ux } from '@/lib/uxCopy';
import { useConfirmAction } from '@/components/ui/ConfirmAction';
import { useReminderDraft } from '@/components/practice/useReminderDraft';
import { useAuth } from '@/lib/AuthContext';
import { activeHomePractice } from '@/lib/practiceDevice';
import { HomePracticeNotice, useActiveHomePractice } from '@/components/practice/PracticeReminder';
import { useTranslation } from 'react-i18next';
import PremiumDialog from '@/components/ui/PremiumDialog';
import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMemberOptions } from '@/hooks/useMemberOptions';
import { getGoalReminderCopy, isDailyPractice, dailyReminderConflict, prepareGoalReminder, localReminderInput } from '@/lib/goalReminderForm';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BottomSheetSelect from '@/components/ui/bottom-sheet-select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Bell, Trash2, Plus, Mail, AppWindow, Check } from 'lucide-react';

const REMINDER_TYPE_OPTIONS = [
  { value: 'goal_deadline', label: 'Goal Deadline' },
  { value: 'milestone_deadline', label: 'Milestone Deadline' },
  { value: 'weekly_checkin', label: 'Weekly Check-in' },
  { value: 'custom', label: 'Custom' },
];

const NOTIFICATION_METHOD_OPTIONS = [
  { value: 'both', label: 'Email + In-App' },
  { value: 'email', label: 'Email Only' },
  { value: 'in_app', label: 'In-App Only' },
];

const FREQUENCY_OPTIONS = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const initialDraft = {
  reminder_type: 'goal_deadline', days_before: 3, notification_method: 'both', frequency: 'once', active: true
};

export default function ReminderSettings({ goal, onClose }) {
  const confirmAction = useConfirmAction();
  const { t, i18n } = useTranslation();
  const copy = getGoalReminderCopy(i18n.resolvedLanguage || i18n.language);
  const { time } = useMemberOptions();
  const { user } = useAuth();
  const [formError, setFormError] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [checking, setChecking] = useState(false);
  const saving = useRef(false);
  const { draft: newReminder, begin, setDraft, requestExit, confirmation } = useReminderDraft();
  const showAddForm = Boolean(newReminder);
  const homeActive = useActiveHomePractice(user?.id);
  const homeConflict = homeActive && newReminder?.active !== false && isDailyPractice(newReminder);

  const setNewReminder = (draft) => {
    setConflict(null);
    setDraft(draft);
  };

  const closeDraft = () => {
    setFormError(false);
    setConflict(null);
    begin(null);
  };

  const reminderTypes = REMINDER_TYPE_OPTIONS.map(option => ({ ...option, label: t(`path_ui.${option.value === 'goal_deadline' ? 'deadline' : option.value}`) }));
  const methods = NOTIFICATION_METHOD_OPTIONS.map(option => ({ ...option, label: t(`path_ui.${option.value}`) }));
  const frequencies = FREQUENCY_OPTIONS.map(option => ({ ...option, label: t(`path_ui.${option.value}`) }));
  const queryClient = useQueryClient();

  const { data: reminders = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['goalReminders', goal.id],
    queryFn: () => base44.entities.GoalReminder.filter({ goal_id: goal.id })
  });

  const createReminder = useMutation({
    mutationFn: (data) => base44.entities.GoalReminder.create({
      ...data,
      goal_id: goal.id
    }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['goalReminders', goal.id] });
      const previousReminders = queryClient.getQueryData(['goalReminders', goal.id]);
      queryClient.setQueryData(['goalReminders', goal.id], (old = []) => [{
        ...data,
        goal_id: goal.id,
        id: `temp-${Date.now()}`
      }, ...old]);
      return { previousReminders };
    },
    onSuccess: closeDraft,
    onError: (_error, _variables, context) => {
      if (context?.previousReminders) {
        queryClient.setQueryData(['goalReminders', goal.id], context.previousReminders);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['goalReminders', goal.id] });
    }
  });

  const toggleReminder = useMutation({
    mutationFn: ({ id, ...changes }) => base44.entities.GoalReminder.update(id, changes),
    onMutate: async ({ id, ...changes }) => {
      await queryClient.cancelQueries({ queryKey: ['goalReminders', goal.id] });
      const previousReminders = queryClient.getQueryData(['goalReminders', goal.id]);
      queryClient.setQueryData(['goalReminders', goal.id], (old = []) =>
        old.map((reminder) => reminder.id === id ? { ...reminder, ...changes } : reminder)
      );
      return { previousReminders };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousReminders) {
        queryClient.setQueryData(['goalReminders', goal.id], context.previousReminders);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['goalReminders', goal.id] });
    }
  });

  const deleteReminder = useMutation({
    mutationFn: (id) => base44.entities.GoalReminder.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['goalReminders', goal.id] });
      const previousReminders = queryClient.getQueryData(['goalReminders', goal.id]);
      queryClient.setQueryData(['goalReminders', goal.id], (old = []) => old.filter((reminder) => reminder.id !== id));
      return { previousReminders };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousReminders) {
        queryClient.setQueryData(['goalReminders', goal.id], context.previousReminders);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['goalReminders', goal.id] });
    }
  });

  const busy = checking || createReminder.isPending || toggleReminder.isPending || deleteReminder.isPending;

  // Check the latest goal-scoped list before any optimistic insertion or activation.
  // Do not silently merge, delete or reactivate a user's existing reminder.
  const saveActive = async (data, confirmedId = null) => {
    if (saving.current || busy) return;
    saving.current = true;
    setFormError(false);
    setConflict(null);
    try {
      if (!data.id && data.active === false) {
        await createReminder.mutateAsync(data);
        return;
      }
      const daily = data.reminder_type === 'custom' && data.frequency === 'daily';
      if (confirmedId && (!daily || data.id)) {
        setFormError(true);
        return;
      }
      if (daily) {
        setChecking(true);
        const { data: current } = await refetch({ throwOnError: true });
        const candidate = data.id ? current.find(row => row.id === data.id) : { ...data, goal_id: goal.id };
        if (!candidate || candidate.goal_id !== goal.id) {
          setFormError(true);
          return;
        }
        if (isDailyPractice(candidate) && activeHomePractice(user?.id)) {
          setConflict({ kind: 'device' });
          return;
        }
        const match = dailyReminderConflict(current, candidate);
        if (match?.kind === 'active') {
          setConflict(match);
          return;
        }
        if (confirmedId) {
          // Re-check the exact row after consent. Never create on a stale confirmation.
          if (match?.kind !== 'paused' || match.id !== confirmedId ||
              Date.parse(candidate.next_send_date) <= Date.now()) {
            setFormError(true);
            return;
          }
          await toggleReminder.mutateAsync({
            id: confirmedId, active: true, next_send_date: candidate.next_send_date
          });
          closeDraft();
          return;
        }
        if (match) {
          setConflict(match);
          return;
        }
      }
      if (data.id) await toggleReminder.mutateAsync({ id: data.id, active: true });
      else await createReminder.mutateAsync(data);
    } catch {
      setFormError(true);
    } finally {
      setChecking(false);
      saving.current = false;
    }
  };

  const requestClose = () => {
    if (!saving.current) requestExit(onClose);
  };

  const dailyPractice = () => {
    const next = new Date();
    const [hour, minute] = time.split(':').map(Number);
    next.setHours(hour, minute, 0, 0);
    if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
    setFormError(false);
    createReminder.reset();
    setConflict(null);
    begin({ active: true, reminder_type: 'custom', custom_message: copy.dailyLabel, frequency: 'daily',
      notification_method: 'in_app', scheduled_local: localReminderInput(next), days_before: 3 });
  };

  const handleAddReminder = () => {
    try {
      const reminderData = prepareGoalReminder(newReminder, goal);
      saveActive(reminderData, conflict?.kind === 'paused' ? conflict.id : null);
    } catch {
      setConflict(null);
      setFormError(true);
    }
  };

  const deadlineText = (key, count) => {
    if (count === 1 && (i18n.resolvedLanguage || i18n.language)?.split('-')[0] === 'en') {
      return key === 'before_goal' ? '1 day before deadline' : '1 day before milestone';
    }
    return t('path_ui.' + key, { count });
  };

  const getReminderTypeLabel = (type) => {
    return reminderTypes.find(option => option.value === type)?.label || type;
  };

  const getMethodIcon = (method) => {
    if (method === 'email') return <Mail className="w-3 h-3" />;
    if (method === 'in_app') return <AppWindow className="w-3 h-3" />;
    return <><Mail className="w-3 h-3" /><AppWindow className="w-3 h-3" /></>;
  };

  const duplicateAlert = conflict && conflict.kind !== 'device' && (
    <p role="alert" className="text-sm font-medium">
      {conflict.kind === 'active' ? t('path_ui.duplicate_daily_reminder') :
        conflict.kind === 'paused' ? copy.reactivatePrompt : copy.multiplePaused}
    </p>
  );

  return (
    <PremiumDialog onClose={requestClose} label={t('goals.card.reminders')} className="goal-dialog fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="max-w-2xl w-full max-h-[90vh] overflow-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              {t('path_ui.reminders')}
            </CardTitle>
            <Button variant="ghost" aria-label={t('goals.form.close_aria')} onClick={requestClose}>✕</Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('path_ui.reminder_intro', { title: goal.title })}
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t('path_ui.loading_reminders')}</p>
          ) : isError ? (
            <div role="alert" className="space-y-2"><p>{copy.loadError}</p><Button variant="outline" onClick={() => refetch()}>{t('tools_stage5.retry')}</Button></div>
          ) : (
            <>
              {(formError || createReminder.isError || toggleReminder.isError || deleteReminder.isError) && <p role="alert" className="text-sm text-destructive">{copy.saveError}</p>}
              {!showAddForm && homeActive && conflict?.kind === 'device' && <HomePracticeNotice id="goal-home-conflict" />}
              {!showAddForm && duplicateAlert}
              {reminders.length > 0 && (
                <div className="space-y-2">
                  {reminders.map((reminder) => (
                    <div 
                      key={reminder.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {getReminderTypeLabel(reminder.reminder_type)}
                          </Badge>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            {getMethodIcon(reminder.notification_method)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {reminder.reminder_type === 'goal_deadline' && 
                            deadlineText('before_goal', reminder.days_before)}
                          {reminder.reminder_type === 'milestone_deadline' && 
                            deadlineText('before_milestone', reminder.days_before)}
                          {reminder.reminder_type === 'weekly_checkin' && 
                            t('path_ui.weekly')}
                          {reminder.reminder_type === 'custom' && 
                            reminder.custom_message?.substring(0, 50)}
                        </p>
                        {reminder.reminder_type === 'custom' && Number.isFinite(Date.parse(reminder.next_send_date)) && (
                          <p className="text-sm" data-testid="goal-schedule">
                            {frequencies.find(option => option.value === reminder.frequency)?.label} · <bdi>{new Intl.DateTimeFormat(i18n.resolvedLanguage || i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(reminder.next_send_date))}</bdi>
                          </p>
                        )}
                        {reminder.last_sent && (
                          <p className="text-xs text-gray-400 mt-1">
                            {t('path_ui.last_sent')}: {new Intl.DateTimeFormat(i18n.resolvedLanguage || i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(reminder.last_sent))}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`${t('path_ui.reminders')}: ${getReminderTypeLabel(reminder.reminder_type)}`}
                          checked={reminder.active}
                          disabled={busy}
                          onCheckedChange={(active) => {
                            setConflict(null);
                            if (active) saveActive(reminder);
                            else toggleReminder.mutate({ id: reminder.id, active: false });
                          }}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={busy}
                          onClick={() => {
                            confirmAction(t('path_ui.delete_confirm'), [goal.title, reminder.custom_message || getReminderTypeLabel(reminder.reminder_type), reminder.next_send_date].filter(Boolean).join(' · '), () => {
                              setConflict(null);
                              deleteReminder.mutate(reminder.id);
                            });
                          }}
                          aria-label={t('path_ui.delete_reminder')}
                         mobileLabelKey="delete">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!showAddForm ? (
                <div className="grid gap-2">
                <Button variant="outline" type="button" onClick={dailyPractice} disabled={busy}>
                  <Bell className="h-4 w-4" />{copy.dailyLabel}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => { setConflict(null); begin(initialDraft); }}
                  className="w-full"
                 mobileLabelKey="add">
                  <Plus className="w-4 h-4 mr-2" />
                  {t('path_ui.add')}
                </Button>
                </div>
              ) : (
                <fieldset disabled={busy} className="min-w-0 border rounded-lg p-4 space-y-4 bg-secondary/50">
                  {homeConflict && <HomePracticeNotice id="goal-home-conflict" />}
                  <div className="space-y-2">
                    <Label>{t('path_ui.type')}</Label>
                    <BottomSheetSelect
                      value={newReminder.reminder_type}
                      onValueChange={(value) => 
                        setNewReminder({ ...newReminder, reminder_type: value })
                      }
                      options={reminderTypes}
                      title={t('path_ui.type')}
                    />
                  </div>

                  {(newReminder.reminder_type === 'goal_deadline' || 
                    newReminder.reminder_type === 'milestone_deadline') && (
                    <div className="space-y-2">
                      <Label htmlFor="goal-reminder-days">{t('path_ui.days_before')}</Label>
                      <Input
                        id="goal-reminder-days"
                        type="number"
                        min="0"
                        max="365"
                        step="1"
                        value={newReminder.days_before}
                        onChange={(e) => 
                          setNewReminder({ ...newReminder, days_before: parseInt(e.target.value) })
                        }
                      />
                    </div>
                  )}

                  {newReminder.reminder_type === 'milestone_deadline' && (
                    <div className="space-y-2">
                      <Label>{t('path_ui.select_milestone')}</Label>
                      <BottomSheetSelect
                        value={newReminder.milestone_index?.toString()}
                        onValueChange={(value) => 
                          setNewReminder({ ...newReminder, milestone_index: parseInt(value) })
                        }
                        options={(goal.milestones || []).map((m, idx) => ({
                          value: idx.toString(),
                          label: m.title || t('goals.card.step_default', { number: idx + 1 }),
                        }))}
                        placeholder={t('path_ui.select_milestone')}
                        title={t('path_ui.select_milestone')}
                      />
                    </div>
                  )}

                  {newReminder.reminder_type === 'custom' && (
                    <div className="space-y-2">
                      <Label htmlFor="goal-reminder-message">{t('path_ui.message')}</Label>
                      <Input
                        id="goal-reminder-message"
                        maxLength={4000}
                        placeholder={t('path_ui.message_placeholder')}
                        value={newReminder.custom_message || ''}
                        onChange={(e) => 
                          setNewReminder({ ...newReminder, custom_message: e.target.value })
                        }
                      />
                      <Label htmlFor="goal-reminder-time">{copy.schedule}</Label>
                      <Input id="goal-reminder-time" type="datetime-local" min={localReminderInput(new Date(Date.now() + 60000))}
                        value={newReminder.scheduled_local || ''}
                        onChange={e => setNewReminder({ ...newReminder, scheduled_local: e.target.value })} />
                      <p className="text-xs text-muted-foreground">{copy.scheduleNote}</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>{t('path_ui.send_via')}</Label>
                    <BottomSheetSelect
                      value={newReminder.notification_method}
                      onValueChange={(value) => 
                        setNewReminder({ ...newReminder, notification_method: value })
                      }
                      options={methods}
                      title={t('path_ui.send_via')}
                    />
                  </div>

                  {newReminder.reminder_type !== 'weekly_checkin' && (
                    <div className="space-y-2">
                      <Label>{t('path_ui.frequency')}</Label>
                      <BottomSheetSelect
                        value={newReminder.frequency}
                        onValueChange={(value) => 
                          setNewReminder({ ...newReminder, frequency: value })
                        }
                        options={frequencies}
                        title={t('path_ui.frequency')}
                      />
                    </div>
                  )}

                  <label className="flex min-h-12 items-center gap-3 text-foreground">
                    <input type="checkbox" className="size-5" data-testid="save-paused-goal" checked={newReminder.active === false}
                      disabled={busy} onChange={e => setNewReminder({ ...newReminder, active: !e.target.checked })} />
                    {ux(i18n.language, 'disabled')}
                  </label>
                  {!homeConflict && duplicateAlert}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      data-testid="goal-reminder-submit"
                      onClick={handleAddReminder}
                      aria-describedby={homeConflict ? 'goal-home-conflict' : undefined}
                      disabled={busy || homeConflict || conflict?.kind === 'multiple'}
                      className="h-auto min-w-0 flex-1 whitespace-normal"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      {conflict?.kind === 'paused' ? copy.reactivate : t('path_ui.create')}
                    </Button>
                    <Button
                      variant="outline"
                      type="button"
                      data-testid="goal-reminder-cancel"
                      disabled={busy}
                      onClick={() => requestExit(() => {
                        closeDraft();
                        createReminder.reset();
                        toggleReminder.reset();
                      })}
                    >
                      {t('goals.form.cancel')}
                    </Button>
                  </div>
                </fieldset>
              )}
            </>
          )}
        </CardContent>
      </Card>
      {confirmation}
    </PremiumDialog>
  );
}
