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
const taskTitle = task => text(typeof task === 'string' ? task : task?.task);

export default function ThoughtRecordReview({ draft, locked, saving, failed, onSave, onCancel, onEdit }) {
  const { t, i18n } = useTranslation();
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(fields.map(([key]) => [key, text(draft[key])])),
    emotions: journalLabels(draft.emotions, i18n.language).join(', '),
    anxiety: Number.isFinite(draft.emotion_ratings?.anxiety) ? draft.emotion_ratings.anxiety : '',
    tasks: [...(Array.isArray(draft.homework) ? draft.homework.map(taskTitle) : []), '']
  }));
  function change(key, value) {
    onEdit();
    setValues(previous => ({ ...previous, [key]: value }));
  }
  function submit(event) {
    event.preventDefault();
    if (saving || !values.situation.trim()) return;
    const { emotions, anxiety, tasks, ...record } = values;
    const homework = tasks.map((title, index) => {
      const task = title.trim();
      if (!task) return null;
      const source = draft.homework?.[index];
      if (typeof source === 'string') return task;
      const item = { task };
      if (Number.isFinite(source?.duration_minutes)) item.duration_minutes = source.duration_minutes;
      if (text(source?.success_criteria)) item.success_criteria = source.success_criteria;
      if (typeof source?.user_committed === 'boolean') item.user_committed = source.user_committed;
      return item;
    }).filter(Boolean);
    onSave({
      ...record, homework, emotions: journalLabels(emotions.split(/[,،;\n]/), 'en'),
      emotion_ratings: anxiety === '' ? null : { anxiety: Number(anxiety) }
    });
  }
  return (
    <form onSubmit={submit} className="mt-3 space-y-4">
      <fieldset disabled={locked || saving} className="min-w-0 space-y-3">
        {fields.map(([key, label]) => (
          <label key={key} className="block text-sm font-medium">
            {t('journal_ui.' + label)}
            <Textarea name={key} required={key === 'situation'} dir="auto" rows={2}
              value={values[key]} onChange={e => change(key, e.target.value)} className="mt-1 min-h-16 text-base" />
          </label>
        ))}
        <label className="block text-sm font-medium">
          {t('chat_stage2.anxiety')}
          <Input type="number" min="0" max="10" name="anxiety" value={values.anxiety}
            onChange={e => change('anxiety', e.target.value)} className="mt-1 min-h-11 text-base" />
        </label>
        {values.tasks.map((title, index) => {
          const source = draft.homework?.[index];
          return <label key={index} className="block text-sm font-medium">
            {t('journal_ui.cards.homework')} {index + 1}
            <Textarea rows={2} name={'task-' + index} dir="auto" value={title} className="mt-1 min-h-16 text-base"
              onChange={e => change('tasks', values.tasks.map((v, i) => i === index ? e.target.value : v))} />
            {title.trim() && Number.isFinite(source?.duration_minutes) && <span className="block">{t('journal_ui.cards.duration', { count: source.duration_minutes })}</span>}
            {title.trim() && text(source?.success_criteria) && <span className="block">{t('journal_ui.cards.success', { text: source.success_criteria })}</span>}
          </label>;
        })}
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
