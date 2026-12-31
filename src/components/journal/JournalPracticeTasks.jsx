import { practiceStatus } from './journalPresentation';
import { useTranslation } from 'react-i18next';

export default function JournalPracticeTasks({ tasks }) {
  const { t } = useTranslation();
  const items = Array.isArray(tasks) ? tasks.filter(task =>
    typeof task === 'string' ? task.trim() : typeof task?.task === 'string' && task.task.trim()
  ) : [];
  if (!items.length) return null;
  return (
    <section className="rounded-2xl border border-border bg-secondary/70 p-4">
      <h3 className="mb-2 text-sm font-bold text-foreground">{t('journal_ui.cards.homework')}</h3>
      <ul className="space-y-3">{items.map((task, index) => (
        <li key={index} className="border-s-2 border-primary/35 ps-3 text-sm text-foreground [overflow-wrap:anywhere]">
          <p className="font-semibold">{typeof task === 'string' ? task : task.task}</p>
          {practiceStatus(task) && <p className="text-xs">{t('journal_ui.cards.' + practiceStatus(task))}</p>}
          {task.duration_minutes > 0 && <p className="mt-1 text-xs">{t('journal_ui.cards.duration', { count: task.duration_minutes })}</p>}
          {task.success_criteria && <p className="text-xs">{t('journal_ui.cards.success', { text: task.success_criteria })}</p>}
        </li>
      ))}</ul>
    </section>
  );
}
