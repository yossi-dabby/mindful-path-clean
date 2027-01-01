import { practiceStatus } from '../journal/journalPresentation';
import { journalLabels } from '../i18n/journalUiTranslations';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

const fields = [
  ['situation', 'form.situation_label'],
  ['automatic_thoughts', 'cards.automatic_thoughts'],
  ['emotions', 'form.emotions_label'],
  ['evidence_for', 'cards.evidence_for'],
  ['evidence_against', 'cards.evidence_against'],
  ['balanced_thought', 'cards.balanced_thought']
];
const text = value => typeof value === 'string' ? value : '';
const taskFields = task => ({
  title: text(typeof task === 'string' ? task : task?.task),
  status: practiceStatus(task) || 'unconfirmed',
  duration: Number.isFinite(task?.duration_minutes) && task.duration_minutes > 0 ? task.duration_minutes : '',
  success: text(task?.success_criteria)
});

export default function ThoughtRecordReview({ messages, draft, locked, saving, failed, onSave, onCancel, onEdit }) {
  const { t, i18n } = useTranslation();
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(fields.map(([key]) => [key, text(draft[key])])),
    emotions: journalLabels(draft.emotions, i18n.language).join(', '),
    intensity: draft.emotion_intensity ?? '',
    anxiety: Number.isFinite(draft.emotion_ratings?.anxiety) && draft.emotion_ratings.anxiety >= 0 && draft.emotion_ratings.anxiety <= 10 ? draft.emotion_ratings.anxiety : '',
    tasks: [...(Array.isArray(draft.homework) ? draft.homework.map(taskFields) : []), taskFields()]
  }));
  const missing = fields.filter(([key]) => !values[key].trim()).map(([, label]) => t('journal_ui.' + label));
  if (!values.tasks.some(item => item.title.trim())) missing.push(t('journal_ui.cards.homework'));
  const checkThought = values.automatic_thoughts.trim() && values.automatic_thoughts === draft.automatic_thoughts &&
    !messages?.some(turn => turn?.role === 'user' && text(turn.content).includes(values.automatic_thoughts.trim()));
  function change(key, value) {
    onEdit();
    setValues(previous => ({ ...previous, [key]: value }));
  }
  function changeTask(index, field, value) {
    change('tasks', values.tasks.map((item, i) => {
      if (i !== index) return item;
      // A different task needs its own decision, even if the old one was done.
      if (field === 'title' && value.trim() !== item.title.trim()) return { ...item, title: value, status: 'unconfirmed' };
      return { ...item, [field]: value };
    }));
  }
  function submit(event) {
    event.preventDefault();
    if (saving || !values.situation.trim()) return;
    const { emotions, intensity, anxiety, tasks, ...record } = values;
    const homework = tasks.map(({ title, duration, success, status }, index) => {
      const task = title.trim();
      if (!task) return null;
      const source = draft.homework?.[index];
      if (typeof source === 'string' && status === 'unconfirmed' && duration === '' && !success.trim()) return task;
      const item = { task };
      if (duration !== '') item.duration_minutes = Number(duration);
      if (success.trim()) item.success_criteria = success.trim();
      item.user_committed = status === 'committed';
      if (status === 'completed') item.completed = true;
      return item;
    }).filter(Boolean);
    onSave({
      ...record, homework, emotions: journalLabels(emotions.split(/[,،;\n]/), 'en'),
      ...(intensity === '' ? {} : { emotion_intensity: Number(intensity) }),
      emotion_ratings: anxiety === '' ? null : { anxiety: Number(anxiety) }
    });
  }
  return (
    <form onSubmit={submit} className="mt-3 space-y-4">
      <fieldset disabled={locked || saving} className="min-w-0 space-y-3">
        {missing.length > 0 && <p className="text-sm text-muted-foreground" data-testid="review-incomplete">
          {t('chat_stage2.incomplete', { fields: missing.join(', ') })}
        </p>}
        {fields.map(([key, label]) => (
          <label key={key} className="block text-sm font-medium">
            {t('journal_ui.' + label)}
            {key === 'automatic_thoughts' && checkThought && (
              <span id="thought-review-check" className="mt-1 block text-sm font-normal text-muted-foreground">{t('chat_stage2.check_thought')}</span>
            )}
            <Textarea aria-label={t('journal_ui.' + label)} aria-describedby={key === 'automatic_thoughts' && checkThought ? 'thought-review-check' : undefined} name={key} required={key === 'situation'} dir="auto" rows={2}
              value={values[key]} onChange={e => change(key, e.target.value)} className="mt-1 min-h-16 text-base" />
          </label>
        ))}
        <label className="block text-sm font-medium">
          {t('chat_stage2.intensity')}
          <Input type="number" inputMode="numeric" min="1" max="10" step="1" name="emotion_intensity" value={values.intensity}
            onChange={e => change('intensity', e.target.value)} className="mt-1 min-h-11 text-base" />
        </label>
        <label className="block text-sm font-medium">
          {t('chat_stage2.anxiety')}
          <Input type="number" min="0" max="10" name="anxiety" value={values.anxiety}
            onChange={e => change('anxiety', e.target.value)} className="mt-1 min-h-11 text-base" />
        </label>
        {values.tasks.map(({ title, duration, success, status }, index) => (
          <div key={index} className="min-w-0 space-y-2 rounded-xl border p-3 text-sm font-medium">
            <label className="block">
              {t('journal_ui.cards.homework')} {index + 1}
              <Textarea rows={2} name={'task-' + index} dir="auto" value={title} className="mt-1 min-h-16 text-base"
                onChange={e => changeTask(index, 'title', e.target.value)} />
            </label>
            {title.trim() && <>
              <label className="block text-sm font-medium">
                {t('journal_ui.form.practice_status')}
                <select name={'practice-status-' + index} value={status}
                  className="mt-1 block min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base"
                  onChange={e => changeTask(index, 'status', e.target.value)}>
                  <option value="unconfirmed">{t('journal_ui.cards.unconfirmed')}</option>
                  <option value="committed">{t('journal_ui.cards.committed')}</option>
                  <option value="completed">{t('journal_ui.cards.completed')}</option>
                </select>
              </label>
              <label className="block">
                {t('journal_ui.form.task_minutes')}
                <Input type="number" min="0.01" step="any" name={'duration-' + index} value={duration}
                  onChange={e => changeTask(index, 'duration', e.target.value)} className="mt-1 min-h-11 text-base" />
              </label>
              <label className="block">
                {t('journal_ui.form.task_success')}
                <Textarea rows={2} name={'success-' + index} dir="auto" value={success}
                  onChange={e => changeTask(index, 'success', e.target.value)} className="mt-1 min-h-16 text-base" />
              </label>
            </>}
          </div>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" data-testid="thought-confirm" disabled={saving || !values.situation.trim()} className="min-h-11 h-auto whitespace-normal">
          {t(saving ? 'chat_stage2.saving' : failed ? 'common.retry' : 'chat_stage2.save_action')}
        </Button>
        <Button type="button" disabled={saving} onClick={onCancel} variant="outline" className="min-h-11">{t('common.cancel')}</Button>
      </div>
    </form>
  );
}
