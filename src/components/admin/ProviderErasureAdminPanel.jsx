import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getProviderErasureCopy } from '@/components/i18n/providerErasureCopy';
import { withTimeout } from '@/lib/promiseTimeout';

const reviewStates = ['pending', 'deleted_confirmed', 'none_verified'];
export default function ProviderErasureAdminPanel() {
  const { t, i18n } = useTranslation();
  const c = getProviderErasureCopy(i18n.resolvedLanguage || i18n.language);
  const [requests, setRequests] = useState(null);
  const [selected, setSelected] = useState(null);
  const [offset, setOffset] = useState(null);
  const [ticket, setTicket] = useState('');
  const [date, setDate] = useState('');
  const [count, setCount] = useState('');
  const [agents, setAgents] = useState('');
  const [files, setFiles] = useState('pending');
  const [memories, setMemories] = useState('pending');
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const statusText = state => state === 'references_cleared' ? c.stateCleared :
    state === 'confirmed' ? c.stateConfirmed : t('file_deletion.state_' + state);
  const select = (data, subject) => {
    setSelected({ ...data, subject_user_id: data.subject_user_id || subject || '' });
    setTicket(data.ticket_reference || '');
    setDate(data.provider_confirmed_date || '');
    setCount(data.conversation_count == null ? '' : String(data.conversation_count));
    setAgents((data.agents_covered || []).join(', '));
    setFiles(data.conversation_files);
    setMemories(data.agent_memories);
  };
  const run = async (action, requestId, next = 0) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setAttested(false);
    try {
      const payload = { action, ...(action === 'list' ? { offset: next } : { request_id: requestId }) };
      if (action === 'submitted') payload.ticket_reference = ticket.trim();
      if (action === 'confirm') Object.assign(payload, {
        ticket_reference: selected.ticket_reference, provider_confirmed_date: date,
        conversation_count: Number(count), agents_covered: agents.split(',').map(s => s.trim()).filter(Boolean),
        all_agents_confirmed: attested
      });
      if (action === 'review') Object.assign(payload, { conversation_files: files, agent_memories: memories, review_evidence_confirmed: attested });
      if (action === 'clear') payload.clear_confirmed = attested;
      const res = await withTimeout(base44.functions.invoke('providerErasure', payload), 20000);
      const data = res?.data;
      if (data?.error) throw Object.assign(new Error('Request failed'), { code: data.error });
      if (action === 'list') {
        if (!Array.isArray(data?.requests)) throw new Error('Invalid response');
        setRequests(old => next ? [...(old || []), ...data.requests] : data.requests);
        setOffset(data.next_offset ?? null); setSelected(null);
      } else {
        if (data?.id !== requestId || !data.status || (action === 'prepare' && !data.subject_user_id)) throw new Error('Invalid response');
        if (action === 'clear') setSelected(null);
        else select(data, action === 'prepare' ? '' : selected?.subject_user_id);
        setRequests(old => (old || []).map(row => row.id === requestId ? { ...row, ...Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'subject_user_id')) } : row));
      }
    } catch (e) {
      const code = e?.response?.data?.error || e?.code;
      setError(['ACCOUNT_REMOVAL_NOT_CONFIRMED','ACCOUNT_STATUS_UNAVAILABLE'].includes(code) ? c.notRemoved : t('file_deletion.error'));
      setSelected(null);
    } finally { lock.current = false; setBusy(false); }
  };
  const check = text => <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm"><Checkbox className="m-2.5" checked={attested} disabled={busy} onCheckedChange={value => setAttested(value === true)} />{text}</label>;
  const reviewSelect = (id, label, value, original, change) => <div className="space-y-1">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={value} disabled={busy || original !== 'pending'} onChange={event => { change(event.target.value); setAttested(false); }} className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground">
      {reviewStates.map(state => <option key={state} value={state}>{c[state]}</option>)}
    </select>
  </div>;
  const allReviewed = selected?.conversation_files !== 'pending' && selected?.agent_memories !== 'pending';
  return <Card data-testid="provider-erasure-admin">
    <CardHeader><CardTitle>{c.title}</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm">{c.notice}</p>
      <Button variant="outline" disabled={busy} onClick={() => run('list')}>{t('file_deletion.refresh')}</Button>
      {error && <p role="alert">{error}</p>}
      {requests?.length === 0 && <p>{c.empty}</p>}
      <ul className="space-y-2">{(requests || []).map(row => <li key={row.id} className="space-y-2 rounded-xl border p-3 text-sm">
        <p dir="ltr" className="break-all">{row.id}</p><p>{statusText(row.status)}</p>
        {row.status !== 'references_cleared' && <Button variant="outline" disabled={busy} onClick={() => run('prepare', row.id)}>{c.open}</Button>}
        {row.provider_confirmed_date && <p>{c.date}: {row.provider_confirmed_date} · {c.count}: {row.conversation_count}</p>}
      </li>)}</ul>
      {offset !== null && <Button disabled={busy} onClick={() => run('list', null, offset)}>{t('file_deletion.more')}</Button>}
      {selected && <div className="space-y-3 rounded-xl border p-4 text-sm">
        <p dir="ltr" className="break-all">{selected.id}</p>
        <p>{statusText(selected.status)}</p>
        <p>{c.userId}: <code dir="ltr" className="break-all select-text">{selected.subject_user_id}</code></p>
        {selected.status === 'requested' && <>
          <label htmlFor="provider-ticket">{t('file_deletion.ticket')}</label>
          <Input id="provider-ticket" dir="ltr" value={ticket} disabled={busy} maxLength={160} onChange={e => setTicket(e.target.value)} />
          <Button disabled={busy || ticket.trim().length < 3} onClick={() => run('submitted', selected.id)}>{t('file_deletion.submitted')}</Button>
        </>}
        {selected.status === 'submitted' && <>
          <p>{t('file_deletion.ticket')}: {selected.ticket_reference}</p>
          <label htmlFor="provider-date">{c.date}</label>
          <Input id="provider-date" type="date" value={date} disabled={busy} onChange={e => { setDate(e.target.value); setAttested(false); }} />
          <label htmlFor="provider-count">{c.count}</label>
          <Input id="provider-count" type="number" min="0" step="1" value={count} disabled={busy} onChange={e => { setCount(e.target.value); setAttested(false); }} />
          <label htmlFor="provider-agents">{c.agents}</label>
          <Input id="provider-agents" dir="ltr" value={agents} disabled={busy} maxLength={4096} onChange={e => { setAgents(e.target.value); setAttested(false); }} placeholder="ai_coach, cbt_therapist" />
          {check(c.all)}
          <Button disabled={busy || !attested || !date || count === '' || !Number.isSafeInteger(Number(count)) || Number(count) < 0 || (Number(count) > 0 && !agents.trim())} onClick={() => run('confirm', selected.id)}>{t('file_deletion.confirm')}</Button>
        </>}
        {selected.status === 'confirmed' && <>
          <p>{t('file_deletion.ticket')}: {selected.ticket_reference}</p>
          <p>{c.date}: {selected.provider_confirmed_date} · {c.count}: {selected.conversation_count}</p>
          <p>{c.agents}: {selected.agents_covered.join(', ') || '—'}</p>
          {reviewSelect('provider-files', c.files, files, selected.conversation_files, setFiles)}
          {reviewSelect('provider-memories', c.memories, memories, selected.agent_memories, setMemories)}
          {!allReviewed ? <>
            {check(c.reviewCheck)}
            <Button disabled={busy || !attested || (files === selected.conversation_files && memories === selected.agent_memories)} onClick={() => run('review', selected.id)}>{c.review}</Button>
          </> : <>
            {check(c.clearCheck)}
            <Button disabled={busy || !attested} onClick={() => run('clear', selected.id)}>{c.clear}</Button>
          </>}
        </>}
      </div>}
    </CardContent>
  </Card>;
}
